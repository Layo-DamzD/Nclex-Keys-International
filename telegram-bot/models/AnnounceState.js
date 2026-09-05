const mongoose = require('mongoose');

// Tracks when the bot last posted its "connect your account" announcement in
// a group, so re-adding the bot or redeploying it does NOT spam the group
// and every known student's DMs over and over.
const announceStateSchema = new mongoose.Schema({
  chatId: {
    type: String,
    required: true,
    unique: true,
    index: true,
  },
  lastAnnouncedAt: {
    type: Date,
    default: null,
  },
  // The arrival announcement is PINNED in the group until every pending
  // member has connected their account (then auto-unpinned).
  pinnedMessageId: {
    type: Number,
    default: null,
  },
  // True once at least one new member joined while the announcement was
  // pinned — the auto-unpin only fires if pending existed AND now all cleared.
  hadPendingSinceAnnounce: {
    type: Boolean,
    default: false,
  },
});

module.exports = mongoose.model('AnnounceState', announceStateSchema);
