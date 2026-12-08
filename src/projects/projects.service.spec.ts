import { NotFoundException } from '@nestjs/common';
import {
  adminUser,
  makeProject,
  OTHER_ID,
  PROJECT_ID,
  regularUser,
  USER_ID,
} from '../testing/fixtures';
import { asPrismaService, createPrismaMock, type PrismaMock } from '../testing/prisma.mock';
import { ProjectsService } from './projects.service';
describe('ProjectsService', () => {
  let prisma: PrismaMock;
  let service: ProjectsService;
  beforeEach(() => {
    prisma = createPrismaMock();
    service = new ProjectsService(asPrismaService(prisma));
  });
  describe('scopeFor', () => {
    it('restricts USER to their own rows and lets ADMIN see everything', () => {
      expect(ProjectsService.scopeFor(regularUser)).toEqual({ ownerId: USER_ID });
      expect(ProjectsService.scopeFor(adminUser)).toEqual({});
    });
  });
  it('create assigns the caller as owner', async () => {
    prisma.project.create.mockResolvedValue(makeProject());
    await service.create(regularUser, { name: 'Demo project', description: 'd' });
    expect(prisma.project.create).toHaveBeenCalledWith({
      data: { name: 'Demo project', description: 'd', ownerId: USER_ID },
    });
  });
  it('findAll paginates within the ownership scope', async () => {
    prisma.project.findMany.mockResolvedValue([makeProject()]);
    prisma.project.count.mockResolvedValue(1);
    const result = await service.findAll(regularUser, { page: 1, limit: 20 });
    expect(result.meta).toEqual({ page: 1, limit: 20, total: 1, totalPages: 1 });
    expect(prisma.project.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { ownerId: USER_ID }, skip: 0, take: 20 }),
    );
    expect(prisma.project.count).toHaveBeenCalledWith({ where: { ownerId: USER_ID } });
  });
  it('findAll as ADMIN has no owner filter', async () => {
    prisma.project.findMany.mockResolvedValue([]);
    prisma.project.count.mockResolvedValue(0);
    const result = await service.findAll(adminUser, { page: 1, limit: 20 });
    expect(result.meta.totalPages).toBe(0);
    expect(prisma.project.count).toHaveBeenCalledWith({ where: {} });
  });
  it('findOne returns the project when visible', async () => {
    prisma.project.findFirst.mockResolvedValue(makeProject());
    await expect(service.findOne(regularUser, PROJECT_ID)).resolves.toMatchObject({
      id: PROJECT_ID,
    });
    expect(prisma.project.findFirst).toHaveBeenCalledWith({
      where: { id: PROJECT_ID, ownerId: USER_ID },
    });
  });
  it("findOne hides other users' projects behind a 404", async () => {
    prisma.project.findFirst.mockResolvedValue(null);
    const other = { ...regularUser, id: OTHER_ID };
    await expect(service.findOne(other, PROJECT_ID)).rejects.toBeInstanceOf(NotFoundException);
  });
  it('update checks visibility first, then patches', async () => {
    prisma.project.findFirst.mockResolvedValue(makeProject());
    prisma.project.update.mockResolvedValue(makeProject({ name: 'Renamed' }));
    const result = await service.update(regularUser, PROJECT_ID, { name: 'Renamed' });
    expect(result.name).toBe('Renamed');
    expect(prisma.project.update).toHaveBeenCalledWith({
      where: { id: PROJECT_ID },
      data: { name: 'Renamed' },
    });
  });
  it('update of an invisible project is a 404 and does not write', async () => {
    prisma.project.findFirst.mockResolvedValue(null);
    await expect(service.update(regularUser, PROJECT_ID, { name: 'x' })).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(prisma.project.update).not.toHaveBeenCalled();
  });
  it('remove deletes a visible project', async () => {
    prisma.project.findFirst.mockResolvedValue(makeProject());
    prisma.project.delete.mockResolvedValue(makeProject());
    await service.remove(regularUser, PROJECT_ID);
    expect(prisma.project.delete).toHaveBeenCalledWith({ where: { id: PROJECT_ID } });
  });
});
