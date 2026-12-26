import { defineApp } from '@strapi/strapi';
import { applyEditorSettings } from './editor-settings';

export default defineApp({
  async bootstrap({ strapi }) {
    await applyEditorSettings(strapi);
  },
});
