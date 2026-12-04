import { BadRequestException, Controller, Get, Param, ParseUUIDPipe, Post, Res, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiTags } from '@nestjs/swagger';
import { DataSource } from 'typeorm';
import { randomUUID } from 'crypto';
import { mkdir, writeFile } from 'fs/promises';
import { resolve } from 'path';
import { Response } from 'express';
import { Attachment } from '../../database/entities';
import { CurrentUser, Principal } from '../../common/http';
@ApiBearerAuth() @ApiTags('Attachments') @Controller('attachments')
export class AttachmentsController {
 constructor(private db: DataSource) {}
 @Post() @ApiConsumes('multipart/form-data') @ApiBody({ schema: { type: 'object', properties: { file: { type: 'string', format: 'binary' } } } })
 @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 5 * 1024 * 1024, files: 1 } }))
 async upload(@CurrentUser() u: Principal, @UploadedFile() file: Express.Multer.File) {
   if (!file) throw new BadRequestException('Chọn ảnh PNG/JPEG/WebP tối đa 5MB.');
   const b = file.buffer; let ext = '';
   if (b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) ext = 'png';
   if (b[0] === 255 && b[1] === 216 && b[2] === 255) ext = 'jpg';
   if (b.subarray(0, 4).toString() === 'RIFF' && b.subarray(8, 12).toString() === 'WEBP') ext = 'webp';
   if (!ext) throw new BadRequestException('File không phải ảnh PNG/JPEG/WebP hợp lệ.');
   const filename = `${randomUUID()}.${ext}`; await mkdir(resolve('uploads'), { recursive: true }); await writeFile(resolve('uploads', filename), b, { flag: 'wx' });
   return this.db.manager.save(Attachment, this.db.manager.create(Attachment, { userId: u.id, filename, originalName: file.originalname.slice(0, 100), mime: ext === 'jpg' ? 'image/jpeg' : `image/${ext}`, size: file.size }));
 }
 @Get(':id') async get(@CurrentUser() u: Principal, @Param('id', ParseUUIDPipe) id: string, @Res() res: Response) {
   const a = await this.db.manager.findOneBy(Attachment, { id, userId: u.id }); if (!a) throw new BadRequestException('Không tìm thấy ảnh có quyền truy cập.');
   res.setHeader('Content-Type', a.mime); res.setHeader('X-Content-Type-Options', 'nosniff'); res.sendFile(resolve('uploads', a.filename));
 }
}
