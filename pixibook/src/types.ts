import { Application, Container } from 'pixi.js';
import type { Container as DIContainer } from 'inversify';

export type ControlSchema =
  | { type: 'number'; key: string; label?: string; min?: number; max?: number; step?: number; default: number }
  | { type: 'boolean'; key: string; label?: string; default: boolean }
  | { type: 'text'; key: string; label?: string; default: string }
  | { type: 'select'; key: string; label?: string; options: string[]; default: string }
  | { type: 'color'; key: string; label?: string; default: string };

export type ControlValues = Record<string, number | boolean | string>;

export type StoryMeta = {
  id: string;
  title: string;
  description?: string;
  controls?: ControlSchema[];
  assets?: string[];
  dev?: boolean;
};

export type StoryContext = {
  app: Application;
  stage: Container;
  uTime: number;
  di: DIContainer;
  controls: ControlValues;
  onChange: (fn: () => void) => void;
};

export interface PixiStory {
  meta: StoryMeta;
  create(container: Container, ctx: StoryContext): void | (() => void);
}