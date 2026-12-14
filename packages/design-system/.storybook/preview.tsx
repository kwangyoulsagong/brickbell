import type { Preview } from '@storybook/react-vite';
import '../src/fonts.css';
import './preview.css';

const preview: Preview = {
  globalTypes: {
    theme: {
      description: '라이트 · 다크',
      toolbar: { icon: 'contrast', items: ['light', 'dark'], dynamicTitle: true },
    },
  },
  initialGlobals: { theme: 'light' },
  parameters: {
    layout: 'fullscreen',
    a11y: { test: 'error' },
    viewport: {
      options: {
        mobile: { name: 'mobile', styles: { width: '390px', height: '844px' } },
        tablet: { name: 'tablet', styles: { width: '768px', height: '1024px' } },
        desktop: { name: 'desktop', styles: { width: '1280px', height: '800px' } },
      },
    },
  },
  decorators: [
    (Story, { globals }) => (
      <div data-theme={globals.theme} className="bg-default text-16 text-primary min-h-dvh p-6 font-sans">
        <Story />
      </div>
    ),
  ],
};

export default preview;
