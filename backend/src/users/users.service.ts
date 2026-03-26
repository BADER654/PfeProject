import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, ILike } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { User } from './entities/user.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { LoginDto } from './dto/login.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { UpdateNotificationPreferencesDto } from './dto/update-notification-preferences.dto';
import { AuthService } from './auth.service';
import { userRole } from 'utils/constants';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly authService: AuthService,
  ) { }

  async getCurrentUser(id: number): Promise<User | null> {
    return this.userRepository.findOne({
      where: { id },
    });
  }

  async register(registerDto: CreateUserDto) {
    return this.authService.register(registerDto);
  }

  async login(loginDto: LoginDto) {
    return this.authService.login(loginDto);
  }

  async logout(userId: number) {
    return this.authService.logout(userId);
  }

  async activateUser(id: number) {
    return this.authService.activateUser(id);
  }

  async deactivateUser(id: number) {
    return this.authService.deactivateUser(id);
  }

  async changeUserRole(adminId: number, targetUserId: number, newRole: userRole) {
    return this.authService.changeUserRole(adminId, targetUserId, newRole);
  }

  async getAllUsers(): Promise<User[]> {
    return this.userRepository.find({
      relations: ['articles'],
    });
  }

  async getUserById(id: number): Promise<User | null> {
    const user = await this.userRepository.findOne({ where: { id } });

    if (!user) {
      throw new NotFoundException(`Utilisateur avec l'ID ${id} non trouvé.`);
    }

    return user;
  }

  async verifyEmail(userId: number, verificationToken: string): Promise<{ message: string }> {
    const user = await this.getCurrentUser(userId);

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (user.verificationToken === null) {
      throw new NotFoundException('There is no verification token');
    }

    if (user.verificationToken !== verificationToken) {
      throw new BadRequestException('Invalid link');
    }

    user.isActive = true;
    user.verificationToken = null as unknown as string;

    await this.userRepository.save(user);

    return {
      message: 'Your email has been verified, please log in to your account',
    };
  }

  sendResetPassword(email: string): Promise<{ message: string }> {
    return this.authService.sendResetPasswordLink(email);
  }

  getResetPassword(userId: number, resetPasswordToken: string): Promise<{ message: string }> {
    return this.authService.getResetPasswordLink(userId, resetPasswordToken);
  }

  resetPassword(dto: ResetPasswordDto): Promise<{ message: string }> {
    return this.authService.resetPassword(dto);
  }

  async findByNames(
    mentions: { firstName: string; lastName: string }[],
  ): Promise<User[]> {
    if (mentions.length === 0) {
      return [];
    }

    const query = this.userRepository.createQueryBuilder('user');

    mentions.forEach((mention, index) => {
      const firstParam = `first${index}`;
      const lastParam = `last${index}`;
      const condition = `(user.firstName = :${firstParam} AND user.lastName = :${lastParam})`;

      if (index === 0) {
        query.where(condition, {
          [firstParam]: mention.firstName,
          [lastParam]: mention.lastName,
        });
      } else {
        query.orWhere(condition, {
          [firstParam]: mention.firstName,
          [lastParam]: mention.lastName,
        });
      }
    });

    return query.getMany();
  }

  async update(id: number, updateUserDto: UpdateUserDto): Promise<User> {
    const user = await this.userRepository.preload({
      id,
      ...updateUserDto,
    });

    if (!user) {
      throw new NotFoundException(`User #${id} not found`);
    }

    return this.userRepository.save(user);
  }

  async remove(id: number): Promise<{ message: string }> {
    const user = await this.userRepository.findOne({ where: { id } });

    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }

    await this.userRepository.remove(user);

    return {
      message: `User with ID ${id} has been successfully deleted`,
    };
  }

  async searchUsers(query: string): Promise<Partial<User>[]> {
    if (!query || query.length < 2) {
      return [];
    }

    return this.userRepository.find({
      where: [
        { firstName: ILike(`${query}%`) },
        { lastName: ILike(`${query}%`) },
      ],
      select: ['id', 'firstName', 'lastName'],
      take: 5,
    });
  }

  async changePassword(
    userId: number,
    dto: ChangePasswordDto,
  ): Promise<{ message: string }> {
    const user = await this.userRepository.findOne({ where: { id: userId } });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const isMatch = await bcrypt.compare(dto.currentPassword, user.password);
    if (!isMatch) {
      throw new BadRequestException('Current password is incorrect');
    }

    const hashedPassword = await bcrypt.hash(dto.newPassword, 10);
    user.password = hashedPassword;
    await this.userRepository.save(user);

    return { message: 'Password changed successfully' };
  }

  async updateNotificationPreferences(
    userId: number,
    dto: UpdateNotificationPreferencesDto,
  ): Promise<{ message: string }> {
    await this.userRepository.update(userId, dto);

    return { message: 'Notification preferences updated' };
  }
}
