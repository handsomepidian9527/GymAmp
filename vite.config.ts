import { defineConfig } from 'vite';

// Relative asset paths so the same build works at a GitHub Pages sub-path
// (https://<user>.github.io/GymAmp/), at a domain root, and from `vite preview`.
export default defineConfig({ base: './' });
