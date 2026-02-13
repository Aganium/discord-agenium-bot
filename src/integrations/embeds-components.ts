import {
  Client, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle,
  StringSelectMenuBuilder, ModalBuilder, TextInputBuilder, TextInputStyle,
  Interaction, ButtonInteraction, StringSelectMenuInteraction, ModalSubmitInteraction,
  MessageActionRowComponentBuilder,
} from 'discord.js';
import type { Integration } from './loader';

export type ComponentHandler = (interaction: ButtonInteraction | StringSelectMenuInteraction | ModalSubmitInteraction) => Promise<void>;

export class EmbedsComponents implements Integration {
  name = 'embeds-components';
  capabilities = [
    'embed-create', 'button-create', 'select-menu-create',
    'modal-create', 'component-handler',
  ];

  private handlers = new Map<string, ComponentHandler>();

  init(client: Client) {
    client.on('interactionCreate', async (interaction: Interaction) => {
      let customId: string | undefined;
      if (interaction.isButton()) customId = interaction.customId;
      else if (interaction.isStringSelectMenu()) customId = interaction.customId;
      else if (interaction.isModalSubmit()) customId = interaction.customId;
      else return;

      // Check prefix match for namespaced IDs (e.g., "ticket:open" matches "ticket:*")
      const handler = this.handlers.get(customId!) ??
        [...this.handlers.entries()].find(([k]) => k.endsWith(':*') && customId!.startsWith(k.slice(0, -1)))?.[1];

      if (handler) {
        try {
          await handler(interaction as any);
        } catch (err) {
          console.error(`[components] Handler error for ${customId}:`, err);
        }
      }
    });
  }

  registerHandler(customId: string, handler: ComponentHandler) {
    this.handlers.set(customId, handler);
  }

  // ── Builder Helpers ──

  static createEmbed(opts: {
    title?: string; description?: string; color?: number;
    fields?: Array<{ name: string; value: string; inline?: boolean }>;
    footer?: string; thumbnail?: string; image?: string; url?: string;
    author?: { name: string; iconURL?: string; url?: string };
    timestamp?: boolean;
  }) {
    const embed = new EmbedBuilder();
    if (opts.title) embed.setTitle(opts.title);
    if (opts.description) embed.setDescription(opts.description);
    if (opts.color) embed.setColor(opts.color);
    if (opts.fields) embed.addFields(opts.fields);
    if (opts.footer) embed.setFooter({ text: opts.footer });
    if (opts.thumbnail) embed.setThumbnail(opts.thumbnail);
    if (opts.image) embed.setImage(opts.image);
    if (opts.url) embed.setURL(opts.url);
    if (opts.author) embed.setAuthor(opts.author);
    if (opts.timestamp) embed.setTimestamp();
    return embed;
  }

  static createButtons(buttons: Array<{
    customId: string; label: string;
    style?: 'primary' | 'secondary' | 'success' | 'danger' | 'link';
    emoji?: string; url?: string; disabled?: boolean;
  }>) {
    const styleMap: Record<string, ButtonStyle> = {
      primary: ButtonStyle.Primary, secondary: ButtonStyle.Secondary,
      success: ButtonStyle.Success, danger: ButtonStyle.Danger,
      link: ButtonStyle.Link,
    };
    const row = new ActionRowBuilder<MessageActionRowComponentBuilder>();
    for (const btn of buttons) {
      const b = new ButtonBuilder()
        .setLabel(btn.label)
        .setStyle(styleMap[btn.style ?? 'primary'] ?? ButtonStyle.Primary);
      if (btn.style === 'link' && btn.url) b.setURL(btn.url);
      else b.setCustomId(btn.customId);
      if (btn.emoji) b.setEmoji(btn.emoji);
      if (btn.disabled) b.setDisabled(true);
      row.addComponents(b);
    }
    return row;
  }

  static createSelectMenu(opts: {
    customId: string; placeholder?: string; minValues?: number; maxValues?: number;
    options: Array<{ label: string; value: string; description?: string; emoji?: string }>;
  }) {
    const menu = new StringSelectMenuBuilder()
      .setCustomId(opts.customId)
      .setPlaceholder(opts.placeholder ?? 'Select an option')
      .setMinValues(opts.minValues ?? 1)
      .setMaxValues(opts.maxValues ?? 1)
      .addOptions(opts.options);
    return new ActionRowBuilder<MessageActionRowComponentBuilder>().addComponents(menu);
  }

  static createModal(opts: {
    customId: string; title: string;
    fields: Array<{
      customId: string; label: string; style?: 'short' | 'paragraph';
      placeholder?: string; required?: boolean; value?: string;
      minLength?: number; maxLength?: number;
    }>;
  }) {
    const modal = new ModalBuilder()
      .setCustomId(opts.customId)
      .setTitle(opts.title);

    for (const field of opts.fields) {
      const input = new TextInputBuilder()
        .setCustomId(field.customId)
        .setLabel(field.label)
        .setStyle(field.style === 'paragraph' ? TextInputStyle.Paragraph : TextInputStyle.Short);
      if (field.placeholder) input.setPlaceholder(field.placeholder);
      if (field.required !== undefined) input.setRequired(field.required);
      if (field.value) input.setValue(field.value);
      if (field.minLength) input.setMinLength(field.minLength);
      if (field.maxLength) input.setMaxLength(field.maxLength);
      modal.addComponents(new ActionRowBuilder<TextInputBuilder>().addComponents(input));
    }
    return modal;
  }
}
