import React, { useState, useEffect } from 'react';
import { 
  collection, 
  query, 
  orderBy, 
  onSnapshot, 
  updateDoc, 
  doc, 
  arrayUnion,
  arrayRemove,
  deleteDoc
} from 'firebase/firestore';
import { ref, deleteObject } from 'firebase/storage';
import { db, storage } from '../lib/firebase';
import { useAuth } from '../context/AuthContext';
import PostCard from '../components/PostCard';
import { TrendingUp } from 'lucide-react';
import { toast } from 'react-hot-toast';

const Trending = () => {
  const [posts, setPosts] = useState([]);
  const { user } = useAuth();

  useEffect(() => {
    const q = query(collection(db, 'posts'), orderBy('likes', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const postsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setPosts(postsData);
    });

    return unsubscribe;
  }, []);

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
        await updateDoc(postRef, {
          likedBy: arrayRemove(user.uid),
          likes: (post.likes || 1) - 1
        });
      } else {
        await updateDoc(postRef, {
          likedBy: arrayUnion(user.uid),
          likes: (post.likes || 0) + 1,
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
    <div className="trending-container">
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '32px' }}>
        <div style={{ padding: '10px', background: 'rgba(99, 102, 241, 0.1)', borderRadius: '12px', color: 'var(--accent-primary)' }}>
          <TrendingUp size={24} />
        </div>
        <div>
          <h1 style={{ fontSize: '1.5rem' }}>Trending Now</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>The hottest discussions on campus.</p>
        </div>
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

export default Trending;
