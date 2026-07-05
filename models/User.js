const mongoose = require('mongoose');

// Blueprint for a User
const userSchema = new mongoose.Schema({
    username: { 
        type: String, 
        required: true, 
        unique: true // No two users can have the exact same username
    },
    password: { 
        type: String, 
        required: true 
    }
});

module.exports = mongoose.model('User', userSchema);