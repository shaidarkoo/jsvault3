function createVaultLogoSVG({ theme = 'dark', compact = false } = {}) {
  brandSvgUidCounter += 1;
  const uid = `jsv_${brandSvgUidCounter}`;
  const isLight = theme === 'light';
  const fg = isLight ? '#09090b' : '#F8FAFC';
  const bg = isLight ? '#ffffff' : '#090A0F';

  const jPath = 'M 218 85 H 282 V 93 C 266 93 263 97 263 115 V 275 C 263 328 232 355 190 355 C 160 355 142 338 142 315 C 142 298 153 288 166 288 C 179 288 188 298 188 310 C 188 320 181 327 174 330 C 179 341 190 346 202 346 C 225 346 237 325 237 282 V 115 C 237 97 234 93 218 93 Z';
  const sPath = 'M 308 132 L 311 178 H 304 C 296 150 275 130 245 130 C 216 130 198 147 198 170 C 198 195 220 207 256 221 C 301 238 326 258 326 298 C 326 340 291 368 242 368 C 215 368 192 360 182 356 L 179 306 H 186 C 196 340 218 360 248 360 C 280 360 300 341 300 315 C 300 288 278 275 241 261 C 196 244 172 224 172 185 C 172 146 204 122 248 122 C 272 122 293 128 308 132 Z';
  const sOverlapCut = 'M 172 185 C 172 224 196 244 241 261 C 278 275 300 288 300 315 L 326 298 C 326 258 301 238 256 221 C 220 207 198 195 198 170 Z';

  const viewBox = compact ? '115 70 270 315' : '85 65 330 375';
  const wordmark = compact ? '' : `
    <text x="250" y="424" text-anchor="middle" fill="${fg}" font-family="Inter, -apple-system, BlinkMacSystemFont, sans-serif" font-weight="800" font-size="38" letter-spacing="8">VAULT</text>
  `;

  return `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" role="img" aria-label="JS-Vault">
      <defs>
        <mask id="${uid}_v">
          <rect x="0" y="0" width="500" height="520" fill="white" />
          <path d="${jPath}" fill="black" stroke="black" stroke-width="14" stroke-linejoin="round" />
          <path d="${sPath}" fill="black" stroke="black" stroke-width="14" stroke-linejoin="round" />
        </mask>
        <mask id="${uid}_j">
          <rect x="0" y="0" width="500" height="520" fill="white" />
          <path d="${sOverlapCut}" fill="black" stroke="black" stroke-width="10" stroke-linejoin="round" />
        </mask>
      </defs>
      <g mask="url(#${uid}_v)" fill="none" stroke="${fg}">
        <circle cx="250" cy="235" r="126" stroke-width="4" />
        <circle cx="250" cy="235" r="117" stroke-width="2" />
        <circle cx="250" cy="235" r="108" stroke-width="8" stroke-dasharray="2.2 6.27" />
        <circle cx="250" cy="235" r="99" stroke-width="2" />
        <circle cx="250" cy="235" r="46" stroke-width="3.5" />
        <g stroke-width="3.5" stroke-linecap="round">
          <line x1="180" y1="165" x2="217" y2="202" />
          <line x1="283" y1="268" x2="320" y2="305" />
          <line x1="320" y1="165" x2="283" y2="202" />
          <line x1="217" y1="268" x2="180" y2="305" />
        </g>
      </g>
      <g fill="${fg}">
        <path mask="url(#${uid}_j)" d="${jPath}" />
        <path d="${sPath}" />
        <g fill="${bg}" stroke="${fg}" stroke-width="1.5">
          <path d="M 244.5 236 A 6 6 0 1 1 255.5 236 L 257.5 248 H 242.5 Z" />
        </g>
      </g>
      ${wordmark}
    </svg>
  `;
}

function mountBrandLogos() {
  const mounts = [
    ['bootSplashLogo', { theme: 'dark', compact: true }],
    ['brandLogoMount', { theme: 'dark', compact: true }],
    ['mobileHeaderLogoMount', { theme: 'dark', compact: true }],
    ['vaultWatermarkBg', { theme: 'dark', compact: false }],
    ['mobileWatermarkBg', { theme: 'dark', compact: false }],
    ['itemModalWatermark', { theme: 'dark', compact: false }]
  ];
  mounts.forEach(([id, opts]) => {
    const el = document.getElementById(id);
    if (el) el.innerHTML = createVaultLogoSVG(opts);
  });
  document.querySelectorAll('[data-modal-logo]').forEach(el => {
    el.innerHTML = createVaultLogoSVG({ theme: 'dark', compact: true });
  });
}
