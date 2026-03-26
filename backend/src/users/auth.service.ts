import { BadRequestException, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';
import { randomBytes } from 'node:crypto';
import { User } from './entities/user.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { LoginDto } from './dto/login.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { MailService } from '../mail/mail.service';
import { NotificationService } from '../notification/notification.service';
import { NotificationType, userRole } from 'utils/constants';
import { JwtPayloadType } from 'utils/types';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly jwtService: JwtService,
    private readonly mailService: MailService,
    private readonly config: ConfigService,
    private readonly notificationService: NotificationService,
  ) {}

  async register(registerDto: CreateUserDto): Promise<{ message: string }> {
    const { email, password, firstName, lastName } = registerDto;

    const existingUser = await this.userRepository.findOne({ where: { email } });
    if (existingUser) {
      throw new BadRequestException('User already exists');
    }

    const hashedPassword = await this.hashPassword(password);

    const newUser = this.userRepository.create({
      email,
      firstName,
      lastName,
      password: hashedPassword,
      verificationToken: randomBytes(32).toString('hex'),
      role: userRole.EMPLOYEE,
      isActive: false,
      status: false,
    });

    const savedUser = await this.userRepository.save(newUser);
    const link = this.generateLink(savedUser.id, savedUser.verificationToken);

    await this.mailService.sendVerifyEmailTemplate(email, link);

    return {
      message: 'Verification token has been sent to your email, please verify your email address',
    };
  }

  async login(loginDto: LoginDto): Promise<{ accessToken: string } | { message: string }> {
    const { email, password } = loginDto;

    const user = await this.userRepository.findOne({ where: { email } });
    if (!user) {
      throw new BadRequestException('Invalid email or password');
    }

    const isPasswordMatch = await bcrypt.compare(password, user.password);
    if (!isPasswordMatch) {
      throw new BadRequestException('Invalid email or password');
    }

    if (!user.isActive) {
      let verificationToken = user.verificationToken;

      if (!verificationToken) {
        user.verificationToken = randomBytes(32).toString('hex');
        const result = await this.userRepository.save(user);
        verificationToken = result.verificationToken;
      }

      const link = this.generateLink(user.id, verificationToken);
      await this.mailService.sendVerifyEmailTemplate(email, link);

      return {
        message: 'Verification token has been sent to your email, please verify your email address',
      };
    }

    if (!user.status) {
      throw new BadRequestException(
        'Your account has not been approved by an administrator yet. Please wait for approval.',
      );
    }

    await this.userRepository.update(user.id, {
      isOnline: true,
      lastSeenAt: new Date(),
    });

    const accessToken = await this.generateJWT({
      sub: user.id,
      role: user.role,
    });

    return { accessToken };
  }

  async logout(userId: number): Promise<{ message: string }> {
    await this.userRepository.update(userId, {
      isOnline: false,
      lastSeenAt: new Date(),
    });

    return { message: 'Logged out successfully' };
  }

  async sendResetPasswordLink(email: string): Promise<{ message: string }> {
    const user = await this.userRepository.findOne({ where: { email } });
    if (!user) {
      throw new BadRequestException('User with given email does not exist');
    }

    user.resetPasswordToken = randomBytes(32).toString('hex');
    const result = await this.userRepository.save(user);

    const resetPasswordLink = `${this.config.get<string>('CLIENT_DOMAIN')}/reset-password/${user.id}/${result.resetPasswordToken}`;
    await this.mailService.sendResetPasswordTemplate(email, resetPasswordLink);

    return {
      message: 'Password reset link sent to your email, please check your inbox',
    };
  }

  async getResetPasswordLink(
    userId: number,
    resetPasswordToken: string,
  ): Promise<{ message: string }> {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new BadRequestException('Invalid link');
    }

    if (
      user.resetPasswordToken === null ||
      user.resetPasswordToken !== resetPasswordToken
    ) {
      throw new BadRequestException('Invalid link');
    }

    return { message: 'Valid link' };
  }

  async resetPassword(dto: ResetPasswordDto): Promise<{ message: string }> {
    const { userId, resetPasswordToken, newPassword } = dto;

    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new BadRequestException('Invalid link');
    }

    if (
      user.resetPasswordToken === null ||
      user.resetPasswordToken !== resetPasswordToken
    ) {
      throw new BadRequestException('Invalid link');
    }

    const hashedPassword = await this.hashPassword(newPassword);
    user.password = hashedPassword;
    user.resetPasswordToken = '';
    await this.userRepository.save(user);

    return { message: 'Password reset successfully, please log in' };
  }

  async hashPassword(password: string): Promise<string> {
    const salt = await bcrypt.genSalt(10);
    return bcrypt.hash(password, salt);
  }

  private generateJWT(payload: JwtPayloadType): Promise<string> {
    return this.jwtService.signAsync(payload);
  }

  private generateLink(userId: number, verificationToken: string): string {
    return `${this.config.get<string>('DOMAIN')}/api/users/verify-email/${userId}/${verificationToken}`;
  }

  async activateUser(userId: number): Promise<{ message: string }> {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new BadRequestException('User not found');
    }

    if (user.status) {
      throw new BadRequestException('User is already activated');
    }

    user.status = true;
    await this.userRepository.save(user);

    return { message: 'User account has been activated successfully' };
  }

  async deactivateUser(userId: number): Promise<{ message: string }> {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new BadRequestException('User not found');
    }

    if (!user.status) {
      throw new BadRequestException('User is already deactivated');
    }

    user.status = false;
    await this.userRepository.save(user);

    return { message: 'User account has been deactivated' };
  }

  async changeUserRole(
    adminId: number,
    targetUserId: number,
    newRole: userRole,
  ): Promise<{ message: string }> {
    const user = await this.userRepository.findOne({
      where: { id: targetUserId },
    });

    if (!user) {
      throw new BadRequestException('User not found');
    }

    if (!Object.values(userRole).includes(newRole)) {
      throw new BadRequestException(
        `Invalid role. Possible values: ${Object.values(userRole).join(', ')}`,
      );
    }

    if (adminId === targetUserId) {
      throw new BadRequestException('You cannot change your own role');
    }

    if (newRole !== userRole.ADMIN && user.role === userRole.ADMIN) {
      const adminCount = await this.userRepository.count({
        where: { role: userRole.ADMIN },
      });

      if (adminCount <= 1) {
        throw new BadRequestException(
          'Cannot remove ADMIN role: at least one administrator must remain',
        );
      }
    }

    const oldRole = user.role;
    user.role = newRole;
    await this.userRepository.save(user);

    const admin = await this.userRepository.findOne({
      where: { id: adminId },
    });

    await this.notificationService.createAndNotify(
      NotificationType.USER_ROLE_CHANGED,
      targetUserId,
      admin,
      `Your role has been changed from ${oldRole} to ${newRole}`,
      { oldRole, newRole },
    );

    return {
      message: `User role has been successfully changed to: ${newRole}`,
    };
  }
}
