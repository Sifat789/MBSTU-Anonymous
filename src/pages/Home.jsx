import React, { useState, useEffect, useRef } from 'react';
import { 
  collection, 
  addDoc, 
  query, 
  orderBy, 
  onSnapshot, 
  updateDoc, 
  doc, 
  arrayUnion, 
  arrayRemove, 
  serverTimestamp, 
  deleteDoc 
} from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL, deleteObject } from 'firebase/storage';
import { db, storage } from '../lib/firebase';
import { useAuth } from '../context/AuthContext';
import PostCard from '../components/PostCard';
import { Send, Image as ImageIcon, X } from 'lucide-react';
import { toast } from 'react-hot-toast';

const BOARDS = ['General', 'Issues', 'Teachers', 'Campus Life', 'Admission', 'Events'];

const Home = () => {
  const [posts, setPosts] = useState([]);
  const [content, setContent] = useState('');
  const [board, setBoard] = useState('General');
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const fileInputRef = useRef();
  const { user, isAdmin } = useAuth();

  const [activeFilter, setActiveFilter] = useState('All');

  useEffect(() => {
    const q = query(collection(db, 'posts'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const postsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      
      if (activeFilter === 'All') {
        setPosts(postsData);
      } else {
        setPosts(postsData.filter(p => p.board === activeFilter));
      }
    });

    return unsubscribe;
  }, [activeFilter]);

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        return toast.error('Image must be less than 5MB');
      }
      setImage(file);
      setPreview(URL.createObjectURL(file));
    }
  };

  const removeImage = () => {
    setImage(null);
    setPreview(null);
    setUploadProgress(0);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handlePost = async (e) => {
    e.preventDefault();
    if (!content.trim() && !image) return;

    setLoading(true);
    setUploadProgress(0);
    const toastId = toast.loading('Initializing post...');
    
    try {
      let imageUrl = null;
      if (image) {
        toast.loading('Uploading image (0%)...', { id: toastId });
        const imagePath = `posts/${Date.now()}_${image.name}`;
        const imageRef = ref(storage, imagePath);
        
        const uploadTask = uploadBytesResumable(imageRef, image);
        
        imageUrl = await new Promise((resolve, reject) => {
          uploadTask.on('state_changed', 
            (snapshot) => {
              const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
              setUploadProgress(progress);
              toast.loading(`Uploading image (${Math.round(progress)}%)...`, { id: toastId });
            }, 
            (error) => {
              console.error("Upload error details:", error);
              // Handle specific error codes
              if (error.code === 'storage/unauthorized') {
                reject(new Error('Permission denied. Please check your Firebase Storage rules.'));
              } else if (error.code === 'storage/retry-limit-exceeded') {
                reject(new Error('Upload timed out. Please check your connection.'));
              } else {
                reject(error);
              }
            }, 
            async () => {
              const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
              resolve(downloadURL);
            }
          );
        });
      }

      toast.loading('Saving post...', { id: toastId });
      await addDoc(collection(db, 'posts'), {
        content,
        imageUrl,
        authorId: user.uid,
        createdAt: serverTimestamp(),
        likes: 0,
        dislikes: 0,
        likedBy: [],
        dislikedBy: [],
        commentCount: 0,
        board
      });
      
      setContent('');
      removeImage();
      toast.success('Posted anonymously!', { id: toastId });
    } catch (error) {
      console.error("Full error object:", error);
      toast.error(error.message || 'Failed to post', { id: toastId });
    } finally {
      setLoading(false);
      setUploadProgress(0);
    }
  };

  const handleDelete = async (postId, imageUrl) => {
    if (!window.confirm('Delete this post permanently?')) return;

    const toastId = toast.loading('Deleting post...');
    try {
      // Delete from Firestore
      await deleteDoc(doc(db, 'posts', postId));

      // Delete from Storage if image exists
      if (imageUrl) {
        try {
          const imageRef = ref(storage, imageUrl);
          await deleteObject(imageRef);
        } catch (storageErr) {
          console.error('Error deleting image from storage:', storageErr);
          // Don't fail the whole operation if storage deletion fails
        }
      }

      toast.success('Post deleted successfully', { id: toastId });
    } catch (error) {
      console.error(error);
      toast.error('Failed to delete post', { id: toastId });
    }
  };

  const handleLike = async (postId, post) => {
    const postRef = doc(db, 'posts', postId);
    const hasLiked = post.likedBy?.includes(user.uid);
    const hasDisliked = post.dislikedBy?.includes(user.uid);

    try {
      if (hasLiked) {
        await updateDoc(postRef, {
          likedBy: arrayRemove(user.uid),
          likes: (post.likes || 1) - 1
        });
      } else {
        await updateDoc(postRef, {
          likedBy: arrayUnion(user.uid),
          likes: (post.likes || 0) + 1,
          // Remove from dislike if present
          ...(hasDisliked && {
            dislikedBy: arrayRemove(user.uid),
            dislikes: (post.dislikes || 1) - 1
          })
        });
      }
    } catch (error) {
      console.error(error);
    }
  };

  const handleDislike = async (postId, post) => {
    const postRef = doc(db, 'posts', postId);
    const hasLiked = post.likedBy?.includes(user.uid);
    const hasDisliked = post.dislikedBy?.includes(user.uid);

    try {
      if (hasDisliked) {
        await updateDoc(postRef, {
          dislikedBy: arrayRemove(user.uid),
          dislikes: (post.dislikes || 1) - 1
        });
      } else {
        await updateDoc(postRef, {
          dislikedBy: arrayUnion(user.uid),
          dislikes: (post.dislikes || 0) + 1,
          // Remove from like if present
          ...(hasLiked && {
            likedBy: arrayRemove(user.uid),
            likes: (post.likes || 1) - 1
          })
        });
      }
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <div className="home-container">
      <div className="glass" style={{ padding: '24px', marginBottom: '32px' }}>
        <form onSubmit={handlePost}>
          <div style={{ display: 'flex', gap: '12px', marginBottom: '16px' }}>
            <select 
              value={board} 
              onChange={(e) => setBoard(e.target.value)}
              className="glass"
              style={{ 
                padding: '4px 12px', 
                borderRadius: '8px', 
                fontSize: '0.8rem', 
                color: 'var(--accent-primary)',
                border: '1px solid var(--border-color)',
                outline: 'none',
                cursor: 'pointer'
              }}
            >
              {BOARDS.map(b => <option key={b} value={b} style={{background: '#1a1a20'}}>{b}</option>)}
            </select>
          </div>

          <textarea
            className="input-field"
            placeholder="What's happening on campus?"
            style={{ 
              minHeight: '100px', 
              resize: 'none', 
              background: 'transparent', 
              border: 'none',
              padding: '0',
              fontSize: '1.1rem'
            }}
            value={content}
            onChange={(e) => setContent(e.target.value)}
          />

          {preview && (
            <div style={{ position: 'relative', marginTop: '16px' }}>
              <img src={preview} alt="Preview" style={{ width: '100%', borderRadius: '12px', maxHeight: '300px', objectFit: 'cover' }} />
              <button 
                type="button" 
                onClick={removeImage}
                style={{ position: 'absolute', top: '8px', right: '8px', background: 'rgba(0,0,0,0.5)', color: 'white', padding: '4px', borderRadius: '50%' }}
              >
                <X size={16} />
              </button>
            </div>
          )}

          <div style={{ 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'space-between',
            marginTop: '16px',
            paddingTop: '16px',
            borderTop: '1px solid var(--border-color)'
          }}>
            <div style={{ display: 'flex', gap: '16px', color: 'var(--text-muted)' }}>
              <button 
                type="button" 
                onClick={() => fileInputRef.current.click()}
                style={{ background: 'none', color: 'inherit' }}
              >
                <ImageIcon size={20} />
              </button>
              <input 
                type="file" 
                hidden 
                ref={fileInputRef} 
                accept="image/*" 
                onChange={handleImageChange} 
              />
            </div>
            <button 
              type="submit" 
              disabled={loading || (!content.trim() && !image)} 
              className="btn-primary"
              style={{ width: 'auto', padding: '10px 24px', display: 'flex', alignItems: 'center', gap: '8px' }}
            >
              <Send size={18} />
              {loading ? 'Posting...' : 'Post'}
            </button>
          </div>
        </form>
      </div>

      <div style={{ 
        display: 'flex', 
        gap: '12px', 
        marginBottom: '24px', 
        overflowX: 'auto', 
        paddingBottom: '8px' 
      }}>
        <button
          onClick={() => setActiveFilter('All')}
          className="glass"
          style={{
            padding: '8px 16px',
            whiteSpace: 'nowrap',
            background: activeFilter === 'All' ? 'var(--accent-gradient)' : 'var(--glass-bg)',
            color: activeFilter === 'All' ? 'white' : 'var(--text-secondary)',
            border: 'none',
            borderRadius: '10px',
            fontSize: '0.85rem',
            fontWeight: '600',
            cursor: 'pointer'
          }}
        >
          All Feed
        </button>
        {BOARDS.map(b => (
          <button
            key={b}
            onClick={() => setActiveFilter(b)}
            className="glass"
            style={{
              padding: '8px 16px',
              whiteSpace: 'nowrap',
              background: activeFilter === b ? 'var(--accent-gradient)' : 'var(--glass-bg)',
              color: activeFilter === b ? 'white' : 'var(--text-secondary)',
              border: 'none',
              borderRadius: '10px',
              fontSize: '0.85rem',
              fontWeight: '600',
              cursor: 'pointer'
            }}
          >
            {b}
          </button>
        ))}
      </div>

      <div className="posts-feed">
        {posts.map(post => (
          <PostCard 
            key={post.id} 
            post={post} 
            onLike={(id) => handleLike(id, post)} 
            onDislike={(id) => handleDislike(id, post)} 
            onDelete={handleDelete}
            currentUser={user}
          />
        ))}
      </div>
    </div>
  );
};

export default Home;
