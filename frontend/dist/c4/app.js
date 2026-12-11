const scenes = [...document.querySelectorAll('.scene')];
const railDots = [...document.querySelectorAll('.rail-dot')];
const currentCount = document.getElementById('current-count');
const progressFill = document.getElementById('progress-fill');
const previousButton = document.getElementById('prev-scene');
const nextButton = document.getElementById('next-scene');
let activeIndex = 0;

function goToScene(index) {
  const bounded = Math.max(0, Math.min(scenes.length - 1, index));
  scenes[bounded].scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' });
}

function setActive(index) {
  activeIndex = index;
  scenes.forEach((scene, i) => scene.classList.toggle('is-active', i === index));
  railDots.forEach((dot, i) => {
    dot.classList.toggle('is-current', i === index);
    if (i === index) dot.setAttribute('aria-current', 'step');
    else dot.removeAttribute('aria-current');
  });
  currentCount.textContent = String(index + 1).padStart(2, '0');
  previousButton.disabled = index === 0;
  nextButton.disabled = index === scenes.length - 1;
  progressFill.style.width = `${((index + 1) / scenes.length) * 100}%`;
  document.title = `${scenes[index].dataset.title} · Conecta C4`;
}

const sceneObserver = new IntersectionObserver((entries) => {
  const mostVisible = entries.filter(entry => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
  if (mostVisible) setActive(scenes.indexOf(mostVisible.target));
}, { threshold: [0.35, 0.55, 0.75] });
scenes.forEach(scene => sceneObserver.observe(scene));
railDots.forEach(dot => dot.addEventListener('click', () => goToScene(Number(dot.dataset.go))));
previousButton.addEventListener('click', () => goToScene(activeIndex - 1));
nextButton.addEventListener('click', () => goToScene(activeIndex + 1));

document.addEventListener('keydown', (event) => {
  const tag = document.activeElement?.tagName;
  if (['INPUT', 'TEXTAREA', 'SELECT'].includes(tag) || event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.key === 'ArrowDown' || event.key === 'PageDown') { event.preventDefault(); goToScene(activeIndex + 1); }
  if (event.key === 'ArrowUp' || event.key === 'PageUp') { event.preventDefault(); goToScene(activeIndex - 1); }
  if (event.key === 'Home') { event.preventDefault(); goToScene(0); }
  if (event.key === 'End') { event.preventDefault(); goToScene(scenes.length - 1); }
});

const endpoints = {
  auth: [
    ['POST', '/auth/token', 'Login · obtiene JWT', 'Público'],
    ['GET', '/auth/me', 'Perfil autenticado', 'Todos']
  ],
  aprendices: [
    ['GET', '/aprendices/verificar-duplicado', 'Chequeo no bloqueante por documento', 'Todos'],
    ['POST', '/aprendices/?forzar=bool', 'Crear aprendiz', 'PROF · ADM'],
    ['GET', '/aprendices/?q=&coordinacion_id=', 'Buscar por nombre o documento', 'Todos'],
    ['GET', '/aprendices/{id}', 'Obtener ficha', 'Todos'],
    ['PATCH', '/aprendices/{id}', 'Actualizar aprendiz', 'PROF propio · ADM']
  ],
  atenciones: [
    ['POST', '/atenciones/', 'Registrar atención (PA-01)', 'PROF · ADM'],
    ['GET', '/atenciones/', 'Listar con filtros (PA-04)', 'Todos'],
    ['GET', '/atenciones/{id}', 'Historial completo (PA-02, PA-06)', 'Todos'],
    ['PATCH', '/atenciones/{id}', 'Actualizar estado o categoría', 'PROF propio · ADM']
  ],
  seguimientos: [
    ['POST', '/seguimientos', 'Registrar sesión (PA-03)', 'PROF · ADM'],
    ['GET', '/seguimientos', 'Listar seguimientos', 'Todos'],
    ['POST', '/programaciones', 'Programar próxima sesión', 'PROF · ADM'],
    ['GET', '/programaciones', 'Listar programaciones', 'Todos'],
    ['POST', '/programaciones/{id}/cerrar', 'Marcar realizada', 'PROF · ADM']
  ],
  citaciones: [
    ['POST', '/citaciones/', 'Crear borrador · no envía', 'PROF · ADM'],
    ['PATCH', '/citaciones/{id}', 'Editar borrador', 'PROF · ADM'],
    ['POST', '/citaciones/{id}/enviar', 'Envío real · confirmar_envio=true', 'PROF · ADM'],
    ['GET', '/citaciones/{id_atencion}', 'Listar por atención', 'Todos']
  ],
  indicadores: [
    ['GET', '/indicadores/', 'Métricas con filtros', 'ADM · COORD'],
    ['GET', '/indicadores/exportar/xlsx', 'Descarga de XLSX', 'ADM · COORD']
  ],
  admin: [
    ['POST', '/usuarios/', 'Crear usuario', 'ADM'],
    ['GET', '/usuarios/', 'Listar usuarios', 'ADM'],
    ['PATCH', '/usuarios/{id}', 'Editar usuario o registro', 'ADM'],
    ['GET', '/auditoria/', 'Bitácora filtrable', 'ADM']
  ]
};

const domainNames = { auth: 'AUTH', aprendices: 'APRENDICES', atenciones: 'ATENCIONES', seguimientos: 'SEGUIMIENTOS', citaciones: 'CITACIONES', indicadores: 'INDICADORES', admin: 'USUARIOS + AUDITORÍA' };
const apiPanel = document.getElementById('api-panel');
const apiDomainLabel = document.getElementById('api-domain-label');

function renderEndpoints(domain) {
  apiDomainLabel.textContent = domainNames[domain];
  apiPanel.setAttribute('aria-label', `Endpoints de ${domainNames[domain]}`);
  apiPanel.replaceChildren();
  endpoints[domain].forEach(([method, path, description, role]) => {
    const row = document.createElement('div');
    row.className = 'endpoint-row';
    const methodEl = document.createElement('span');
    methodEl.className = `method-pill ${method.toLowerCase()}`;
    methodEl.textContent = method;
    const pathEl = document.createElement('code');
    pathEl.className = 'endpoint-path';
    pathEl.textContent = path;
    const descriptionEl = document.createElement('span');
    descriptionEl.className = 'endpoint-desc';
    descriptionEl.textContent = description;
    const roleEl = document.createElement('span');
    roleEl.className = 'endpoint-role';
    roleEl.textContent = role;
    row.append(methodEl, pathEl, descriptionEl, roleEl);
    apiPanel.append(row);
  });
}

document.querySelectorAll('.api-tab').forEach((tab, index, tabs) => {
  tab.addEventListener('click', () => {
    tabs.forEach(item => { item.classList.remove('is-selected'); item.setAttribute('aria-selected', 'false'); });
    tab.classList.add('is-selected');
    tab.setAttribute('aria-selected', 'true');
    renderEndpoints(tab.dataset.domain);
  });
  tab.addEventListener('keydown', (event) => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    const nextIndex = (index + (event.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length;
    tabs[nextIndex].focus();
    tabs[nextIndex].click();
  });
});
renderEndpoints('auth');
setActive(0);
