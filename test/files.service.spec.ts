import { FilesService } from '../src/files/files.service';
import * as sharp from 'sharp';

describe('FilesService (Compresión de Imágenes con Sharp)', () => {
  let service: FilesService;
  let mockConfigService: any;

  beforeEach(() => {
    mockConfigService = {
      get: jest.fn().mockReturnValue(80),
    };
    service = new FilesService(mockConfigService);
  });

  it('debe comprimir un buffer de imagen y generar un buffer JPEG válido con ancho <= 1080', async () => {
    // Generar imagen PNG sintética de 1200x800 píxeles
    const sampleBuffer = await sharp({
      create: {
        width: 1200,
        height: 800,
        channels: 3,
        background: { r: 50, g: 150, b: 250 },
      },
    })
      .png()
      .toBuffer();

    const compressedBuffer = await service.compressImage(sampleBuffer);

    expect(compressedBuffer).toBeDefined();
    expect(Buffer.isBuffer(compressedBuffer)).toBe(true);
    expect(compressedBuffer.length).toBeGreaterThan(0);

    // Inspeccionar metadata de la imagen comprimida
    const metadata = await sharp(compressedBuffer).metadata();
    expect(metadata.format).toBe('jpeg');
    expect(metadata.width).toBeLessThanOrEqual(1080);
  });

  it('debe rechazar y propagar error si el buffer es inválido o está corrupto', async () => {
    const corruptBuffer = Buffer.from('not an image payload');

    await expect(service.compressImage(corruptBuffer)).rejects.toThrow();
  });
});
