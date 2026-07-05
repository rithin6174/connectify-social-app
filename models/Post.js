const mongoose = require('mongoose');

const postSchema = new mongoose.Schema({
    author: { type: String, required: true },
    authorId: { type: String, required: true },
    content: { type: String, required: true },
    // NEW: We add an optional string to store the image filename
    image: { type: String, required: false },
    likes: { type: Number, default: 0 },
    comments: [{
        text: String,
        createdAt: { type: Date, default: Date.now }
    }],
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Post', postSchema);