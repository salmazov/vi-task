import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';

import '../pokemon-detail';

type Props = { idOrName: string | number };

const meta = {
  title: 'Catalog/PokemonDetail',
  tags: ['autodocs'],
  render: (args: Props) => html`<pokemon-detail .idOrName=${args.idOrName}></pokemon-detail>`,
  argTypes: {
    idOrName: { control: 'text' },
  },
  args: {
    idOrName: 25,
  },
} satisfies Meta<Props>;

export default meta;
type Story = StoryObj<Props>;

export const ById: Story = {};
export const ByName: Story = { args: { idOrName: 'bulbasaur' } };

