import { maxPhotoSize, photoResize } from './photo';

describe('photoResize', () => {
  it('réduit une photo en paysage sur sa largeur', () => {
    expect(photoResize(4000, 3000)).toEqual({ width: maxPhotoSize, height: null });
  });

  it('réduit une photo en portrait sur sa hauteur', () => {
    expect(photoResize(3000, 4000)).toEqual({ width: null, height: maxPhotoSize });
  });

  it('réduit une photo carrée sur sa largeur', () => {
    expect(photoResize(3000, 3000)).toEqual({ width: maxPhotoSize, height: null });
  });

  it('laisse une photo qui tient déjà, sans l’agrandir', () => {
    expect(photoResize(1600, 900)).toBeNull();
    expect(photoResize(800, 1200)).toBeNull();
  });
});
