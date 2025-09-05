import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';

import '../pokemon-catalog';

type Props = {
  headline?: string;
  limit: number;
  concurrency: number;
};

const meta = {
  title: 'Catalog/PokemonCatalog',
  tags: ['autodocs'],
  render: (args: Props) =>
    html`<pokemon-catalog
      .headline=${args.headline}
      .limit=${args.limit}
      .concurrency=${args.concurrency}
      link-base="#/pokemon/"
    ></pokemon-catalog>`,
  argTypes: {
    headline: { control: 'text' },
    limit: { control: { type: 'number', min: 1, step: 1 } },
    concurrency: { control: { type: 'number', min: 1, max: 30, step: 1 } },
  },
  args: {
    headline: 'These are our products',
    limit: 36,
    concurrency: 12,
  },
} satisfies Meta<Props>;

export default meta;
type Story = StoryObj<Props>;

export const Default: Story = {};

