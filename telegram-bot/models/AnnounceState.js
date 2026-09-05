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
});

module.exports = mongoose.model('AnnounceState', announceStateSchema);
