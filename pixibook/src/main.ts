import 'reflect-metadata';
import { Application, Container as PixiContainer, Ticker } from 'pixi.js';
import { stories } from '@pixibook/stories';
import type { ControlValues, PixiStory } from '@pixibook/types';
import { renderControls } from '@pixibook/lib/controls';
import { onRouteChange, pushRoute, getRoute } from '@pixibook/lib/router';
import { downloadAllAssets } from '@pixibook/lib/assets';
import { buildPixiBookContainer } from '@pixibook/di/container';

const appRoot = document.getElementById('app')!;

const layout = document.createElement('div'); layout.className = 'layout';
const header = document.createElement('header');
header.innerHTML = '<strong>PixiBook</strong><span class="status">— embedded in your app via DI</span>';
const toolbar = document.createElement('div'); toolbar.className = 'toolbar';
const downloadBtn = document.createElement('button'); downloadBtn.textContent = 'Download assets';
const reloadBtn = document.createElement('button'); reloadBtn.textContent = 'Reset story';
toolbar.append(downloadBtn, reloadBtn); header.appendChild(toolbar);

const sidebar = document.createElement('aside'); sidebar.className = 'sidebar';
const storyList = document.createElement('div'); storyList.className = 'story-list'; sidebar.appendChild(storyList);

const content = document.createElement('main'); content.className = 'content';
const controlsWrap = document.createElement('div'); controlsWrap.className = 'controls';
const stageHost = document.createElement('div'); stageHost.style.position = 'absolute'; stageHost.style.inset = '0';
const controlsHost = document.createElement('div');

content.append(stageHost, controlsWrap); controlsWrap.append(controlsHost);
layout.append(header, sidebar, content); appRoot.append(layout);

for (const s of stories) { const a = document.createElement('a'); a.href = '#' + s.meta.id; a.textContent = s.meta.title; if (s.meta.description) a.title = s.meta.description; storyList.appendChild(a); }
function setActiveLink(id: string) { for (const a of storyList.querySelectorAll('a')) a.classList.toggle('active', (a as HTMLAnchorElement).hash === '#' + id); }

const di = buildPixiBookContainer();

const app = new Application();
let stageContainer = new PixiContainer();
let disposer: null | (() => void) = null;
let uTime = 0;
let controls: ControlValues = {};
let changeHandlers: Array<() => void> = [];

function mountPixi(element: HTMLElement) {
  (async () => {
    await app.init({ resizeTo: element, background: '#111' });
    element.appendChild(app.canvas);
    Ticker.shared.add((t) => { uTime += t.deltaMS / 1000; });
  })();
}
mountPixi(stageHost);

function renderStory(story: PixiStory) {
  if (disposer) { try { disposer(); } catch {} disposer = null; }
  app.stage.removeChildren(); app.stage.addChild(stageContainer); stageContainer.removeChildren();

  controls = {}; for (const c of story.meta.controls ?? []) (controls as any)[c.key] = (c as any).default;
  changeHandlers = []; const onChange = (fn: () => void) => changeHandlers.push(fn);

  renderControls(controlsHost, story.meta.controls, controls, () => { for (const fn of changeHandlers) fn(); });

  downloadBtn.onclick = async () => { const list = story.meta.assets ?? []; if (list.length === 0) { alert('No assets defined for this story.'); return; } await downloadAllAssets(list); };
  reloadBtn.onclick = () => renderStory(story);

  const cleanup = story.create(stageContainer, { app, stage: stageContainer, uTime, controls, onChange, di });
  disposer = (typeof cleanup === 'function') ? cleanup : null;
}

function resolveRoute(route: string) {
  const id = route || stories[0]?.meta.id || '';
  const found = stories.find(s => s.meta.id === id);
  if (found) { setActiveLink(found.meta.id); renderStory(found); }
  else { pushRoute(stories[0]?.meta.id || ''); }
}
onRouteChange(resolveRoute);
if (!getRoute() && stories[0]) pushRoute(stories[0].meta.id);

if (import.meta && import.meta.hot) {
  import.meta.hot.accept((newModule) => {
    const route = getRoute();
    const all = (newModule as any).stories as PixiStory[];
    const next = all.find(s => s.meta.id === route) || all[0];
    renderStory(next); setActiveLink(next.meta.id);
  });
}