const {
  SlashCommandBuilder,
  PermissionFlagsBits,
  ChannelType,
  EmbedBuilder,
} = require('discord.js');

const COLOR = 0x2ecc71; // green
const FIELD_MAX = 1024;
const clip = (text) => {
  const t = `${text}`.trim();
  return t.length > FIELD_MAX ? `${t.slice(0, FIELD_MAX - 1)}…` : t;
};

module.exports = {
  data: new SlashCommandBuilder()
    .setName('dealpost')
    .setDescription('Post a professional DEAL COMPLETED embed')
    .addStringOption((o) =>
      o.setName('with').setDescription('Name of the person involved in the deal').setRequired(true).setMaxLength(200)
    )
    .addStringOption((o) =>
      o.setName('item').setDescription('Item or product involved').setRequired(true).setMaxLength(200)
    )
    .addStringOption((o) =>
      o.setName('given').setDescription('What was given in the deal').setRequired(true).setMaxLength(1000)
    )
    .addStringOption((o) =>
      o.setName('fees').setDescription('Deal fees (optional)').setMaxLength(200)
    )
    .addStringOption((o) =>
      o.setName('info').setDescription('Additional deal information (optional)').setMaxLength(1000)
    )
    .addChannelOption((o) =>
      o
        .setName('channel')
        .setDescription('Channel to post the embed in (defaults to this one)')
        .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)
    )
    .addAttachmentOption((o) =>
      o.setName('image').setDescription('Deal proof image (optional)')
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .setDMPermission(false),

  async execute(interaction) {
    const partner = interaction.options.getString('with', true).trim();
    const item = interaction.options.getString('item', true).trim();
    const given = interaction.options.getString('given', true).trim();
    const fees = interaction.options.getString('fees')?.trim() || null;
    const info = interaction.options.getString('info')?.trim() || null;
    const target = interaction.options.getChannel('channel') ?? interaction.channel;
    const image = interaction.options.getAttachment('image');

    if (!partner || !item || !given) {
      return interaction.reply({ content: 'The person, item and given fields cannot be empty.', ephemeral: true });
    }

    // channel checks
    if (!target || !target.isTextBased?.()) {
      return interaction.reply({ content: 'Pick a text channel - that target cannot receive embeds.', ephemeral: true });
    }
    const perms = target.permissionsFor?.(interaction.guild.members.me);
    if (perms && !(perms.has(PermissionFlagsBits.ViewChannel) && perms.has(PermissionFlagsBits.SendMessages) && perms.has(PermissionFlagsBits.EmbedLinks))) {
      return interaction.reply({
        content: `I need **View Channel**, **Send Messages** and **Embed Links** in ${target}.`,
        ephemeral: true,
      });
    }

    // image checks
    if (image && !(image.contentType || '').startsWith('image/')) {
      return interaction.reply({ content: 'The attachment must be an image (png, jpg, gif, webp).', ephemeral: true });
    }

    const now = Math.floor(Date.now() / 1000);
    const fields = [
      { name: '🤝 With', value: clip(partner), inline: true },
      { name: '📦 Item', value: clip(item), inline: true },
      { name: '🕒 Completed', value: `<t:${now}:F>`, inline: true },
      { name: '📤 Given', value: clip(given), inline: false },
    ];
    if (fees) fields.push({ name: '💸 Fees', value: clip(fees), inline: true });
    fields.push({ name: '👤 Completed By', value: `${interaction.user} (${interaction.user.tag})`, inline: true });
    if (info) fields.push({ name: '📝 Additional Info', value: clip(info), inline: false });

    const embed = new EmbedBuilder()
      .setTitle('✅ DEAL COMPLETED')
      .setColor(COLOR)
      .setDescription(`A deal between **${partner}** and ${interaction.user} has been completed successfully.`)
      .addFields(fields)
      .setTimestamp();

    if (image) embed.setImage(image.url);

    try {
      const sent = await target.send({ embeds: [embed] });
      if (target.id === interaction.channelId) {
        return interaction.reply({ content: 'Deal posted.', ephemeral: true });
      }
      return interaction.reply({ content: `Deal posted in ${target}: ${sent.url}`, ephemeral: true });
    } catch (err) {
      console.error('dealpost failed:', err);
      return interaction.reply({ content: 'I could not post the embed there. Check my permissions in that channel.', ephemeral: true });
    }
  },
};
