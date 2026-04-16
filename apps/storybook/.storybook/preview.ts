import '@hk/tokens'
import type { Preview } from '@storybook/react'

export default {
  tags: ['autodocs'],
  parameters: {
    layout: 'centered',
    options: {
      storySort: {
        order: ['Components'],
      },
    },
  },
} satisfies Preview
