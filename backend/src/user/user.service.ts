import {
  Injectable,
  ConflictException,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './entities/user.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { UserRole } from './entities/user-role.enum';
import * as bcrypt from 'bcrypt';

@Injectable()
export class UserService {
  private readonly logger = new Logger(UserService.name);

  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  // async onModuleInit() {
  //   await this.seedSuperAdmin();
  // }

  // private async seedSuperAdmin() {
  //   const username = 'superadmin';
  //   const fullname = 'Super Admin';
  //   const email = 'superadmin@example.com';
  //   const password = 'unicharm';

  //   const existing = await this.userRepository.findOne({
  //     where: { role: UserRole.SUPER_ADMIN },
  //   });

  //   if (existing) {
  //     this.logger.log('Super admin sudah ada, skip seeding.');
  //     return;
  //   }

  //   const hashedPassword = await bcrypt.hash(password, 10);

  //   const superAdmin = this.userRepository.create({
  //     username,
  //     fullname,
  //     email,
  //     password: hashedPassword,
  //     role: UserRole.SUPER_ADMIN,
  //   });

  //   await this.userRepository.save(superAdmin);
  //   this.logger.log(`Super admin berhasil dibuat: ${username}`);
  // }

  async findAll(): Promise<Partial<User>[]> {
    return await this.userRepository.find({
      select: {
        id: true,
        username: true,
        fullname: true,
        email: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
      order: { id: 'DESC' },
    });
  }

  async register(dto: CreateUserDto): Promise<User> {
    const { username, fullname, email, password, role } = dto;

    const existingUser = await this.userRepository.findOne({
      where: [{ username }, { email }],
    });
    if (existingUser) {
      throw new ConflictException('Username atau Email sudah digunakan');
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = this.userRepository.create({
      username,
      fullname,
      email,
      password: hashedPassword,
      role: role || UserRole.PIC,
    });

    const savedUser = await this.userRepository.save(newUser);
    delete (savedUser as Partial<User>).password;
    return savedUser;
  }

  async update(id: number, dto: UpdateUserDto): Promise<User> {
    const user = await this.userRepository.findOne({ where: { id } });
    if (!user) throw new NotFoundException('User tidak ditemukan');

    // Validasi duplikasi username
    if (dto.username && dto.username !== user.username) {
      const existName = await this.userRepository.findOne({
        where: { username: dto.username },
      });
      if (existName) throw new ConflictException('Username sudah digunakan');
      user.username = dto.username;
    }

    // Validasi duplikasi email
    if (dto.email && dto.email !== user.email) {
      const existEmail = await this.userRepository.findOne({
        where: { email: dto.email },
      });
      if (existEmail) throw new ConflictException('Email sudah digunakan');
      user.email = dto.email;
    }

    if (dto.fullname) user.fullname = dto.fullname;
    if (dto.role) user.role = dto.role;

    // Jika admin mereset password user lewat panel
    if (dto.password) {
      const salt = await bcrypt.genSalt(10);
      user.password = await bcrypt.hash(dto.password, salt);
    }

    const updatedUser = await this.userRepository.save(user);
    delete (updatedUser as Partial<User>).password;
    return updatedUser;
  }

  async remove(id: number): Promise<{ message: string }> {
    const user = await this.userRepository.findOne({ where: { id } });
    if (!user) throw new NotFoundException('User tidak ditemukan');

    await this.userRepository.remove(user);
    return { message: `User ${user.username} berhasil dihapus` };
  }

  async changePassword(
    userId: number,
    dto: ChangePasswordDto,
  ): Promise<{ message: string }> {
    // password bertanda select:false di entity, jadi harus diminta eksplisit
    const user = await this.findWithPassword({ id: userId });
    if (!user) throw new NotFoundException('User tidak ditemukan');

    const isMatch = await bcrypt.compare(dto.currentPassword, user.password);
    if (!isMatch) {
      throw new ConflictException('Password lama yang Anda masukkan salah');
    }

    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(dto.newPassword, salt);
    await this.userRepository.save(user);

    return { message: 'Password berhasil diperbarui' };
  }

  async findByUsername(username: string): Promise<User | null> {
    return await this.findWithPassword({ username });
  }

  private async findWithPassword(
    where: { id: number } | { username: string },
  ): Promise<User | null> {
    return await this.userRepository.findOne({
      where,
      select: {
        id: true,
        username: true,
        fullname: true,
        email: true,
        role: true,
        password: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  async findOne(id: number): Promise<User | null> {
    return await this.userRepository.findOne({ where: { id } });
  }
}
