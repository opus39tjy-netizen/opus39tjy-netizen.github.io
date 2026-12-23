/*
 * 后台上传图片时的可选压缩脚本：
 * 选择图片后弹窗询问是否压缩；确认则转为 WebP（最长边 1920px，质量 82%），取消则保持原图上传。
 * 仅处理 JPEG/PNG/WebP（GIF/SVG 保持原样，避免丢失动画或矢量）。
 */
(() => {
  if (window.__cmsImageCompressInstalled) return;
  window.__cmsImageCompressInstalled = true;

  const MAX_SIDE = 1920;
  const QUALITY = 0.82;
  const COMPRESSIBLE = new Set(['image/jpeg', 'image/png', 'image/webp']);
  const skipOnce = new WeakSet();

  const formatSize = (bytes) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
  };

  const compressImage = async (file) => {
    const bitmap = await createImageBitmap(file);
    try {
      const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
      const width = Math.max(1, Math.round(bitmap.width * scale));
      const height = Math.max(1, Math.round(bitmap.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return file;
      ctx.drawImage(bitmap, 0, 0, width, height);
      const blob = await new Promise((resolve) =>
        canvas.toBlob((result) => resolve(result), 'image/webp', QUALITY)
      );
      if (!blob) return file;
      if (blob.size >= file.size && scale === 1) return file;
      const name = `${file.name.replace(/\.[^.]+$/, '')}.webp`;
      return new File([blob], name, {
        type: 'image/webp',
        lastModified: Date.now(),
      });
    } finally {
      bitmap.close?.();
    }
  };

  document.addEventListener(
    'change',
    (event) => {
      const input = event.target;
      if (!(input instanceof HTMLInputElement) || input.type !== 'file') return;
      if (skipOnce.has(input)) {
        skipOnce.delete(input);
        return;
      }

      const files = Array.from(input.files || []);
      if (!files.length) return;
      const images = files.filter((file) => COMPRESSIBLE.has(file.type));
      if (!images.length) return;

      const totalBefore = files.reduce((sum, file) => sum + file.size, 0);
      const confirmed = window.confirm(
        `检测到 ${images.length} 张图片（共 ${formatSize(totalBefore)}）。\n\n` +
          `点击“确定”：压缩为 WebP（最长边 ${MAX_SIDE}px，质量 ${Math.round(QUALITY * 100)}%）\n` +
          `点击“取消”：保持原图上传`
      );
      if (!confirmed) return;

      event.preventDefault();
      event.stopImmediatePropagation();

      (async () => {
        let nextFiles = files;
        try {
          const results = [];
          for (const file of files) {
            results.push(COMPRESSIBLE.has(file.type) ? await compressImage(file) : file);
          }
          nextFiles = results;
        } catch (error) {
          console.warn('[image-compress] 压缩失败，将上传原图', error);
        }

        try {
          const dt = new DataTransfer();
          nextFiles.forEach((file) => dt.items.add(file));
          input.files = dt.files;
        } catch (error) {
          console.warn('[image-compress] 无法替换文件列表，将上传原图', error);
        }

        skipOnce.add(input);
        input.dispatchEvent(new Event('change', { bubbles: true }));
      })();
    },
    true
  );
})();
