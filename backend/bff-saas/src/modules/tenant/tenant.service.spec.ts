import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { TenantService } from './tenant.service';
import { PrismaService } from '../../prisma';

describe('TenantService', () => {
  let service: TenantService;
  let prisma: jest.Mocked<PrismaService>;

  const mockTenant = {
    id: 'tenant-1',
    name: 'Mi Negocio',
    slug: 'mi-negocio',
    ownerId: 'user-1',
    plan: 'FREE_TRIAL',
    status: 'ACTIVE',
    messagesPerMonth: 100,
    language: 'es',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TenantService,
        {
          provide: PrismaService,
          useValue: {
            tenant: {
              findFirst: jest.fn(),
              findMany: jest.fn(),
              findUnique: jest.fn(),
              create: jest.fn(),
              update: jest.fn(),
              delete: jest.fn(),
            },
          },
        },
      ],
    }).compile();

    service = module.get<TenantService>(TenantService);
    prisma = module.get(PrismaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findByOwner', () => {
    it('should return tenant for owner', async () => {
      (prisma.tenant.findFirst as jest.Mock).mockResolvedValue(mockTenant);

      const result = await service.findByOwner('user-1');

      expect(result).toEqual(mockTenant);
      expect(prisma.tenant.findFirst).toHaveBeenCalledWith({
        where: { ownerId: 'user-1' },
      });
    });

    it('should return null if no tenant found', async () => {
      (prisma.tenant.findFirst as jest.Mock).mockResolvedValue(null);

      const result = await service.findByOwner('unknown-user');
      expect(result).toBeNull();
    });
  });

  describe('findBySlug', () => {
    it('should return tenant by slug', async () => {
      (prisma.tenant.findUnique as jest.Mock).mockResolvedValue(mockTenant);

      const result = await service.findBySlug('mi-negocio');

      expect(result).toEqual(mockTenant);
      expect(prisma.tenant.findUnique).toHaveBeenCalledWith({
        where: { slug: 'mi-negocio' },
      });
    });
  });

  describe('create', () => {
    it('should create a tenant with defaults', async () => {
      (prisma.tenant.findMany as jest.Mock).mockResolvedValue([]);
      (prisma.tenant.findUnique as jest.Mock).mockResolvedValue(null);
      (prisma.tenant.create as jest.Mock).mockResolvedValue(mockTenant);

      const result = await service.create({
        name: 'Mi Negocio',
        slug: 'mi-negocio',
        ownerId: 'user-1',
      });

      expect(result).toEqual(mockTenant);
      expect(prisma.tenant.create).toHaveBeenCalledWith({
        data: {
          name: 'Mi Negocio',
          slug: 'mi-negocio',
          ownerId: 'user-1',
          plan: 'FREE_TRIAL',
          language: 'es',
          messagesPerMonth: 100,
          status: 'ACTIVE',
        },
      });
    });

    it('should throw ConflictException if slug is taken', async () => {
      (prisma.tenant.findMany as jest.Mock).mockResolvedValue([]);
      (prisma.tenant.findUnique as jest.Mock).mockResolvedValue(mockTenant);

      await expect(
        service.create({
          name: 'Otro Negocio',
          slug: 'mi-negocio',
          ownerId: 'user-2',
        }),
      ).rejects.toThrow(ConflictException);
    });

    it('should use provided plan and language', async () => {
      (prisma.tenant.findMany as jest.Mock).mockResolvedValue([]);
      (prisma.tenant.findUnique as jest.Mock).mockResolvedValue(null);
      (prisma.tenant.create as jest.Mock).mockResolvedValue({
        ...mockTenant,
        plan: 'STARTER',
        language: 'en',
      });

      await service.create({
        name: 'Mi Negocio',
        slug: 'mi-negocio-2',
        ownerId: 'user-1',
        plan: 'STARTER',
        language: 'en',
      });

      expect(prisma.tenant.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          plan: 'STARTER',
          language: 'en',
        }),
      });
    });
  });

  describe('update', () => {
    it('should update tenant if owner matches', async () => {
      (prisma.tenant.findFirst as jest.Mock).mockResolvedValue(mockTenant);
      (prisma.tenant.update as jest.Mock).mockResolvedValue({
        ...mockTenant,
        name: 'Nuevo Nombre',
      });

      const result = await service.update('tenant-1', 'user-1', {
        name: 'Nuevo Nombre',
      });

      expect(result.name).toBe('Nuevo Nombre');
    });

    it('should throw NotFoundException if tenant not found or wrong owner', async () => {
      (prisma.tenant.findFirst as jest.Mock).mockResolvedValue(null);

      await expect(
        service.update('tenant-1', 'wrong-user', { name: 'X' }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('updateConfig', () => {
    it('should update bot config', async () => {
      (prisma.tenant.findFirst as jest.Mock).mockResolvedValue(mockTenant);
      (prisma.tenant.update as jest.Mock).mockResolvedValue({
        ...mockTenant,
        botName: 'NuevoBot',
      });

      const result = await service.updateConfig('tenant-1', 'user-1', {
        botName: 'NuevoBot',
        welcomeMessage: 'Hola!',
      });

      expect(prisma.tenant.update).toHaveBeenCalledWith({
        where: { id: 'tenant-1' },
        data: { botName: 'NuevoBot', welcomeMessage: 'Hola!' },
      });
    });

    it('should throw NotFoundException if tenant not found', async () => {
      (prisma.tenant.findFirst as jest.Mock).mockResolvedValue(null);

      await expect(
        service.updateConfig('tenant-1', 'wrong-user', { botName: 'X' }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('isSlugAvailable', () => {
    it('should return true if slug is available', async () => {
      (prisma.tenant.findUnique as jest.Mock).mockResolvedValue(null);

      const result = await service.isSlugAvailable('nuevo-slug');
      expect(result).toBe(true);
    });

    it('should return false if slug is taken', async () => {
      (prisma.tenant.findUnique as jest.Mock).mockResolvedValue(mockTenant);

      const result = await service.isSlugAvailable('mi-negocio');
      expect(result).toBe(false);
    });
  });
});
