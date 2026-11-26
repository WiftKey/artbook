(() => {
  const fileInput = byId('dither-file');
  const slider = byId('dither-grain');
  const output = byId('dither-output');
  const status = byId('dither-status');
  const save = byId('dither-save');
  const sample = document.createElement('canvas');
  const sampler = sample.getContext('2d', {willReadFrequently: true});
  const ctx = output.getContext('2d');
  const luminance = (r, g, b) => .2126*r + .7152*g + .0722*b;
  const palette = colors.slice(0, 5).map(([,hex]) => {
    const rgb = hex.slice(1).match(/../g).map(channel => parseInt(channel,16));
    return {rgb, level:luminance(...rgb)};
  }).sort((a,b) => a.level - b.level);

  // Expand the standard Bayer quadrant pattern to an 8-by-8 threshold matrix.
  let matrix = [[0]];
  for (let size = 1; size < 8; size *= 2) {
    const previous = matrix;
    matrix = Array.from({length:2*size}, (_,y) =>
      Array.from({length:2*size}, (_,x) =>
        4*previous[y%size][x%size] + [[0,2],[3,1]][Math.floor(y/size)][Math.floor(x/size)]));
  }

  function quantize(image) {
    const pixels = image.data;
    for (let y=0; y<image.height; y++) {
      for (let x=0; x<image.width; x++) {
        const offset = 4*(y*image.width+x);
        const tone = luminance(pixels[offset], pixels[offset+1], pixels[offset+2]) / 255;
        const target = palette[0].level + tone*(palette[palette.length-1].level-palette[0].level);
        let upper = 1;
        while (upper < palette.length-1 && target > palette[upper].level) upper++;
        const low = palette[upper-1], high = palette[upper];
        const mix = (target-low.level)/(high.level-low.level);
        const threshold = (matrix[y%8][x%8]+.5)/64;
        const chosen = mix > threshold ? high : low;
        pixels[offset] = chosen.rgb[0];
        pixels[offset+1] = chosen.rgb[1];
        pixels[offset+2] = chosen.rgb[2];
      }
    }
  }

  let source, filename, pendingFrame, loadVersion = 0, renderVersion = 0, downloadUrl;
  function clearDownload() {
    save.removeAttribute('href');
    save.setAttribute('aria-disabled','true');
    if (downloadUrl) URL.revokeObjectURL(downloadUrl);
    downloadUrl = null;
  }
  function render() {
    const version = ++renderVersion;
    clearDownload();
    cancelAnimationFrame(pendingFrame);
    const grain = Number(slider.value);
    byId('grain-value').textContent = grain+' px';
    slider.setAttribute('aria-valuetext', grain+' px');
    if (!source) return;
    pendingFrame = requestAnimationFrame(() => {
      const scale = Math.min(1, 2048/Math.max(source.naturalWidth,source.naturalHeight));
      const width = Math.max(1,Math.round(source.naturalWidth*scale));
      const height = Math.max(1,Math.round(source.naturalHeight*scale));
      sample.width = Math.ceil(width/grain);
      sample.height = Math.ceil(height/grain);
      sampler.fillStyle = colors[0][1];
      sampler.fillRect(0,0,sample.width,sample.height);
      sampler.drawImage(source,0,0,sample.width,sample.height);
      const image = sampler.getImageData(0,0,sample.width,sample.height);
      quantize(image);
      sampler.putImageData(image,0,0);
      output.width = width;
      output.height = height;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(sample,0,0,width,height);
      byId('dither-size').textContent = width+' × '+height+' px';
      output.toBlob(blob => {
        if (version !== renderVersion) return;
        if (!blob) {
          status.textContent = 'Не удалось создать PNG. Попробуй другое фото.';
          return;
        }
        downloadUrl = URL.createObjectURL(blob);
        save.href = downloadUrl;
        save.download = filename.replace(/\.[^.]+$/,'')+'-wiftkey.png';
        save.removeAttribute('aria-disabled');
        status.textContent = filename+' · Готово';
      },'image/png');
    });
  }

  async function loadPhoto(url, name) {
    const version = ++loadVersion;
    ++renderVersion;
    cancelAnimationFrame(pendingFrame);
    clearDownload();
    slider.disabled = true;
    status.textContent = 'Обработка фото…';
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      if (version !== loadVersion) return;
      source = image;
      filename = name;
      slider.disabled = false;
      render();
    } catch {
      if (version !== loadVersion) return;
      source = null;
      output.width = 1;
      output.height = 1;
      byId('dither-size').textContent = '';
      status.textContent = 'Не удалось прочитать фото. Выбери файл JPG, PNG или WebP.';
    } finally {
      if (url.startsWith('blob:')) URL.revokeObjectURL(url);
    }
  }
  fileInput.addEventListener('change', () => {
    const file = fileInput.files[0];
    if (file) loadPhoto(URL.createObjectURL(file),file.name);
    fileInput.value = '';
  });
  slider.addEventListener('input',render);
  loadPhoto('assets/portrait.jpg','Анфас.jpg');
})();
