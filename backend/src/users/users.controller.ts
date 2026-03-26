import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  HttpCode,
  HttpStatus,
  UseGuards,
  ParseIntPipe,
  UploadedFile,
  UseInterceptors,
  UsePipes,
  ValidationPipe,
  NotFoundException,
  Res,
  Query,
  ForbiddenException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { join } from 'path';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { LoginDto } from './dto/login.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { UpdateNotificationPreferencesDto } from './dto/update-notification-preferences.dto';
import { Roles } from './decorators/user-role.decorator';
import { CurrentPayload } from './decorators/current-payload.decorator';
import { AuthGuard } from './guards/auth.guard';
import { AuthRolesGuard } from './guards/auth-roles.guard';
import { ActiveUserGuard } from './guards/active-user.guard';
import { userRole } from 'utils/constants';
import type { JwtPayloadType } from 'utils/types';

@Controller('api/users')
export class UsersController {
  constructor(private readonly usersService: UsersService) { }

  @Post('/auth/register')
  register(@Body() body: CreateUserDto) {
    return this.usersService.register(body);
  }

  @HttpCode(HttpStatus.OK)
  @Post('/auth/login')
  login(@Body() body: LoginDto) {
    return this.usersService.login(body);
  }

  @Post('/auth/logout')
  @UseGuards(AuthGuard)
  async logout(@CurrentPayload() payload: JwtPayloadType) {
    return this.usersService.logout(payload.sub);
  }

  @Get('/current-user')
  @UseGuards(AuthGuard, ActiveUserGuard)
  getCurrentUser(@CurrentPayload() payload: JwtPayloadType) {
    return this.usersService.getCurrentUser(payload.sub);
  }

  @Post('admin/:id/activate')
  @Roles(userRole.ADMIN)
  @UseGuards(AuthRolesGuard, ActiveUserGuard)
  async activate(@Param('id', ParseIntPipe) id: number) {
    return this.usersService.activateUser(id);
  }

  @Post('admin/:id/deactivate')
  @Roles(userRole.ADMIN)
  @UseGuards(AuthRolesGuard, ActiveUserGuard)
  async deactivate(@Param('id', ParseIntPipe) id: number) {
    return this.usersService.deactivateUser(id);
  }

  @Post('admin/users/:id/role')
  @Roles(userRole.ADMIN)
  @UseGuards(AuthRolesGuard, ActiveUserGuard)
  async updateRole(
    @Param('id', ParseIntPipe) userId: number,
    @Body('role') newRole: userRole,
    @CurrentPayload() payload: JwtPayloadType,
  ) {
    return this.usersService.changeUserRole(payload.sub, userId, newRole);
  }

  @Patch('me/notifications-preferences')
  @UseGuards(AuthGuard, ActiveUserGuard)
  async updateNotificationPreferences(
    @CurrentPayload() payload: JwtPayloadType,
    @Body() dto: UpdateNotificationPreferencesDto,
  ) {
    return this.usersService.updateNotificationPreferences(payload.sub, dto);
  }

  @Get()
  @UseGuards(AuthRolesGuard, ActiveUserGuard)
  @Roles(userRole.ADMIN)
  async getAllUsers() {
    return this.usersService.getAllUsers();
  }

  @Get(':id')
  @UseGuards(AuthGuard)
  async getUserById(@Param('id', ParseIntPipe) id: number) {
    return this.usersService.getUserById(id);
  }

  @Get('verify-email/:id/:verificationToken')
  verifyEmail(
    @Param('id', ParseIntPipe) id: number,
    @Param('verificationToken') verificationToken: string,
  ) {
    return this.usersService.verifyEmail(id, verificationToken);
  }

  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  forgotPassword(@Body() body: ForgotPasswordDto) {
    return this.usersService.sendResetPassword(body.email);
  }

  @Get('reset-password/:id/:resetPasswordToken')
  getResetPassword(
    @Param('id', ParseIntPipe) id: number,
    @Param('resetPasswordToken') resetPasswordToken: string,
  ) {
    return this.usersService.getResetPassword(id, resetPasswordToken);
  }

  @Post('reset-password')
  resetPassword(@Body() body: ResetPasswordDto) {
    return this.usersService.resetPassword(body);
  }

  @Patch(':id')
  @UseGuards(AuthGuard)
  @UseInterceptors(
    FileInterceptor('profileImage', {
      storage: diskStorage({
        destination: './uploads',
        filename: (req, file, callback) => {
          const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
          const ext = extname(file.originalname);
          callback(null, `profile-${uniqueSuffix}${ext}`);
        },
      }),
    }),
  )
  @UsePipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }))
  async update(
    @Param('id') id: string,
    @Body() updateUserDto: UpdateUserDto,
    @UploadedFile() file: Express.Multer.File,
  ) {
    const updateData = { ...updateUserDto };

    if (file) {
      updateData.profileImage = `/uploads/${file.filename}`;
    }

    return this.usersService.update(+id, updateData);
  }

  @Get('profile-image/:id')
  // @UseGuards(AuthGuard)
  async getProfileImage(
    @Param('id', ParseIntPipe) id: number,
    @Res() res: any,
  ) {
    const user = await this.usersService.getUserById(id);

    if (!user?.profileImage) {
      throw new NotFoundException('User does  not have a profile image');
    }

    const relativePath = user.profileImage.startsWith('/')
      ? user.profileImage.substring(1)
      : user.profileImage;

    const imagePath = join(process.cwd(), relativePath);

    return res.sendFile(imagePath, (err: any) => {
      if (err && !res.headersSent) {
        res.status(404).send({
          message: 'Image file not found on server',
        });
      }
    });
  }

  //   @Get('profile-image/:id')
  // // @UseGuards(AuthGuard)
  // async getProfileImage(
  //   @Param('id', ParseIntPipe) id: number,
  //   @Res() res: any,
  // ) {
  //   const user = await this.usersService.getUserById(id);

  //   let imagePath: string;

  //   if (!user?.profileImage) {
  //     // Return default profile image
  //     imagePath = join(process.cwd(), 'images', 'profile.jpg');
  //   } else {
  //     const relativePath = user.profileImage.startsWith('/')
  //       ? user.profileImage.substring(1)
  //       : user.profileImage;

  //     imagePath = join(process.cwd(), relativePath);
  //   }

  //   return res.sendFile(imagePath, (err: any) => {
  //     if (err && !res.headersSent) {
  //       res.status(404).send({
  //         message: 'Image file not found on server',
  //       });
  //     }
  //   });
  // }

  @Delete('admin/:id')
  @Roles(userRole.ADMIN)
  @UseGuards(AuthRolesGuard)
  async remove(@Param('id', ParseIntPipe) id: number) {
    return this.usersService.remove(id);
  }

  @Get('search')
  @UseGuards(AuthGuard)
  async search(@Query('q') q: string) {
    return this.usersService.searchUsers(q);
  }

  @Post(':id/change-password')
  @UseGuards(AuthGuard, ActiveUserGuard)
  async changePassword(
    @Param('id', ParseIntPipe) id: number,
    @Body() changePasswordDto: ChangePasswordDto,
    @CurrentPayload() payload: JwtPayloadType,
  ) {
    const isAdmin = payload.role === userRole.ADMIN;
    if (payload.sub !== id && !isAdmin) {
      throw new ForbiddenException('You cannot change another user\'s password');
    }

    return this.usersService.changePassword(id, changePasswordDto);
  }
}




