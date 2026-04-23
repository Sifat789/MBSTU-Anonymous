import React, { useState, useEffect } from 'react';
import { 
  collection, 
  query, 
  where, 
  orderBy, 
  onSnapshot,
  updateDoc,
  doc,
  arrayUnion,
  arrayRemove,
  deleteDoc,
  addDoc,
  serverTimestamp
} from 'firebase/firestore';
import { ref, deleteObject } from 'firebase/storage';
import { db, storage } from '../lib/firebase';
import { useAuth } from '../context/AuthContext';
import PostCard from '../components/PostCard';
import { Hash } from 'lucide-react';
import { toast } from 'react-hot-toast';

const BOARDS = ['General', 'Issues', 'Teachers', 'Campus Life', 'Admission', 'Events'];

const Boards = () => {
  const [activeBoard, setActiveBoard] = useState('General');
  const [posts, setPosts] = useState([]);
  const { user } = useAuth();

  useEffect(() => {
    // We'll fetch all posts but filter them locally to avoid index issues 
    // and ensure 100% accuracy while the app is small.
    const q = query(
      collection(db, 'posts'), 
      orderBy('createdAt', 'desc')
    );
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const postsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      
      // Explicitly filter by active board
      const filtered = postsData.filter(p => p.board === activeBoard);
      setPosts(filtered);
    });

    return unsubscribe;
  }, [activeBoard]);

  const handleDelete = async (postId, imageUrl) => {
    if (!window.confirm('Delete this post permanently?')) return;
    const toastId = toast.loading('Deleting post...');
    try {
      await deleteDoc(doc(db, 'posts', postId));
      if (imageUrl) {
        try {
          await deleteObject(ref(storage, imageUrl));
        } catch (e) {}
      }
      toast.success('Post deleted', { id: toastId });
    } catch (error) {
      toast.error('Failed to delete', { id: toastId });
    }
  };

  const handleLike = async (postId, post) => {
    const postRef = doc(db, 'posts', postId);
    const hasLiked = post.likedBy?.includes(user.uid);
    const hasDisliked = post.dislikedBy?.includes(user.uid);
    try {
      if (hasLiked) {
        await updateDoc(postRef, { likedBy: arrayRemove(user.uid), likes: (post.likes || 1) - 1 });
      } else {
        await updateDoc(postRef, { likedBy: arrayUnion(user.uid), likes: (post.likes || 0) + 1, ...(hasDisliked && { dislikedBy: arrayRemove(user.uid), dislikes: (post.dislikes || 1) - 1 }) });
      }
    } catch (e) {}
  };

  const handleDislike = async (postId, post) => {
    const postRef = doc(db, 'posts', postId);
    const hasLiked = post.likedBy?.includes(user.uid);
    const hasDisliked = post.dislikedBy?.includes(user.uid);
    try {
      if (hasDisliked) {
        await updateDoc(postRef, { dislikedBy: arrayRemove(user.uid), dislikes: (post.dislikes || 1) - 1 });
      } else {
        await updateDoc(postRef, { dislikedBy: arrayUnion(user.uid), dislikes: (post.dislikes || 0) + 1, ...(hasLiked && { likedBy: arrayRemove(user.uid), likes: (post.likes || 1) - 1 }) });
      }
    } catch (e) {}
  };

  return (
    <div className="boards-container">
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '32px' }}>
        <div style={{ padding: '10px', background: 'rgba(236, 72, 153, 0.1)', borderRadius: '12px', color: 'var(--accent-secondary)' }}>
          <Hash size={24} />
        </div>
        <div>
          <h1 style={{ fontSize: '1.5rem' }}>Campus Boards</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Join the conversation in specific categories.</p>
        </div>
      </div>

      <div style={{ 
        display: 'flex', 
        gap: '12px', 
        marginBottom: '32px', 
        overflowX: 'auto', 
        paddingBottom: '8px' 
      }}>
        {BOARDS.map(board => (
          <button
            key={board}
            onClick={() => setActiveBoard(board)}
            className="glass"
            style={{
              padding: '10px 24px',
              whiteSpace: 'nowrap',
              background: activeBoard === board ? 'var(--accent-gradient)' : 'var(--glass-bg)',
              color: activeBoard === board ? 'white' : 'var(--text-secondary)',
              border: 'none',
              borderRadius: '12px',
              fontWeight: '600',
              cursor: 'pointer',
              transition: 'all 0.3s ease'
            }}
          >
            {board}
          </button>
        ))}
      </div>

      <div className="glass" style={{ padding: '24px', marginBottom: '32px' }}>
        <p style={{ marginBottom: '12px', fontSize: '0.9rem', color: 'var(--accent-primary)', fontWeight: '600' }}>
          Posting to #{activeBoard}
        </p>
        <form onSubmit={async (e) => {
          e.preventDefault();
          const content = e.target.content.value;
          if (!content.trim()) return;
          
          const toastId = toast.loading('Posting to ' + activeBoard + '...');
          try {
            await addDoc(collection(db, 'posts'), {
              content,
              authorId: user.uid,
              createdAt: serverTimestamp(),
              likes: 0,
              dislikes: 0,
              likedBy: [],
              dislikedBy: [],
              commentCount: 0,
              board: activeBoard
            });
            e.target.reset();
            toast.success('Posted to ' + activeBoard, { id: toastId });
          } catch (err) {
            toast.error('Failed to post', { id: toastId });
          }
        }}>
          <textarea
            name="content"
            className="input-field"
            placeholder={`Share something with the ${activeBoard} community...`}
            style={{ minHeight: '80px', resize: 'none', background: 'transparent', border: 'none', padding: '0' }}
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '12px' }}>
            <button type="submit" className="btn-primary" style={{ width: 'auto', padding: '8px 20px' }}>
              Post Anonymously
            </button>
          </div>
        </form>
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

export default Boards;
