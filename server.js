require('dotenv').config();

const express = require('express');
const mongoose = require('mongoose');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const multer = require('multer');
const path = require('path');

const Post = require('./models/Post'); 
const User = require('./models/User'); 

const app = express();
const express = require('express');
const mongoose = require('mongoose');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const multer = require('multer');
const path = require('path');

const Post = require('./models/Post'); 
const User = require('./models/User'); 

const app = express();
const PORT = process.env.PORT || 3000;

app.set('view engine', 'ejs');
app.use(express.static('public'));
app.use(express.urlencoded({ extended: true }));

app.use(session({ secret: 'my-super-secret-key', resave: false, saveUninitialized: false }));
app.use((req, res, next) => { res.locals.user = req.session.user || null; next(); });

mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/social-media')
    .then(() => console.log('Successfully connected to MongoDB!'))
    .catch(err => console.error('MongoDB connection error:', err));

const storage = multer.diskStorage({
    destination: './public/uploads/',
    filename: function(req, file, cb) {
        cb(null, 'IMAGE-' + Date.now() + path.extname(file.originalname));
    }
});
const upload = multer({ storage: storage });

// --- AUTH ROUTES --- //
app.get('/signup', (req, res) => { res.render('signup'); });
app.post('/signup', async (req, res) => {
    try {
        const hashedPassword = await bcrypt.hash(req.body.password, 10);
        const newUser = new User({ username: req.body.username, password: hashedPassword });
        await newUser.save();
        res.redirect('/login');
    } catch (error) { res.render('signup', { error: 'Username already taken.' }); }
});
app.get('/login', (req, res) => { res.render('login'); });
app.post('/login', async (req, res) => {
    const user = await User.findOne({ username: req.body.username });
    if (user && await bcrypt.compare(req.body.password, user.password)) {
        req.session.user = { id: user._id.toString(), username: user.username };
        res.redirect('/');
    } else { res.render('login', { error: 'Invalid credentials.' }); }
});
app.get('/logout', (req, res) => { req.session.destroy(() => { res.redirect('/'); }); });

// --- NEW SEARCH ROUTE --- //
app.get('/search', async (req, res) => {
    // Grab the 'q' variable from the URL (e.g., localhost:3000/search?q=hello)
    const searchQuery = req.query.q;
    
    // If they searched nothing, send them home
    if (!searchQuery) return res.redirect('/');

    // 1. Search Users: Find users where the username contains the search query
    // $options: 'i' makes it case-insensitive (ignores upper/lowercase)
    const matchedUsers = await User.find({ 
        username: { $regex: searchQuery, $options: 'i' } 
    });

    // 2. Search Posts: Find posts where the content contains the search query
    const matchedPosts = await Post.find({ 
        content: { $regex: searchQuery, $options: 'i' } 
    }).sort({ createdAt: -1 });

    // Render the search page with both arrays of data
    res.render('search', {
        searchQuery: searchQuery,
        users: matchedUsers,
        posts: matchedPosts
    });
});

// --- PROFILE ROUTE --- //
app.get('/profile/:username', async (req, res) => {
    const profileUser = await User.findOne({ username: req.params.username });
    if (!profileUser) return res.redirect('/');
    const userPosts = await Post.find({ authorId: profileUser._id }).sort({ createdAt: -1 });
    res.render('profile', { profileUser: profileUser, posts: userPosts });
});

// --- POST ROUTES --- //
app.get('/', async (req, res) => {
    const allPosts = await Post.find().sort({ createdAt: -1 });
    res.render('index', { pageName: 'Home Feed', posts: allPosts });
});

app.post('/add-post', upload.single('image'), async (req, res) => {
    if (!req.session.user) return res.redirect('/login');
    const newPost = new Post({
        author: req.session.user.username,
        authorId: req.session.user.id,
        content: req.body.content,
        image: req.file ? req.file.filename : null
    });
    await newPost.save();
    res.redirect('/');
});

app.post('/delete-post/:id', async (req, res) => {
    if (!req.session.user) return res.redirect('/login');
    const post = await Post.findById(req.params.id);
    if (post && post.authorId === req.session.user.id) {
        await Post.findByIdAndDelete(req.params.id);
    }
    res.redirect('/');
});

app.post('/like-post/:id', async (req, res) => {
    const postToUpdate = await Post.findById(req.params.id);
    if (postToUpdate) {
        postToUpdate.likes = (postToUpdate.likes || 0) + 1;
        await postToUpdate.save();
    }
    const backURL = req.header('Referer') || '/';
    res.redirect(backURL);
});

app.get('/edit-post/:id', async (req, res) => {
    if (!req.session.user) return res.redirect('/login');
    const postToEdit = await Post.findById(req.params.id);
    if (postToEdit && postToEdit.authorId === req.session.user.id) {
        res.render('edit', { pageName: 'Edit Post', post: postToEdit });
    } else { res.redirect('/'); }
});

app.post('/update-post/:id', async (req, res) => {
    if (!req.session.user) return res.redirect('/login');
    const post = await Post.findById(req.params.id);
    if (post && post.authorId === req.session.user.id) {
        post.content = req.body.content;
        await post.save();
    }
    res.redirect('/');
});

app.post('/add-comment/:id', async (req, res) => {
    const post = await Post.findById(req.params.id);
    if (post) {
        post.comments.push({ text: req.body.commentText, author: req.session.user ? req.session.user.username : 'Anonymous' });
        await post.save();
    }
    const backURL = req.header('Referer') || '/';
    res.redirect(backURL);
});

app.listen(PORT, () => { console.log(`Server is successfully running at http://localhost:${PORT}`); });