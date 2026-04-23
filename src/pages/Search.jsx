import React, { useState, useEffect } from 'react';
import { 
  collection, 
  query, 
  getDocs,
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
import { Search as SearchIcon } from 'lucide-react';
import { toast } from 'react-hot-toast';

const Search = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [allPosts, setAllPosts] = useState([]);
  const [filteredPosts, setFilteredPosts] = useState([]);
  const { user } = useAuth();

  useEffect(() => {
    const fetchPosts = async () => {
      const q = query(collection(db, 'posts'));
      const snapshot = await getDocs(q);
      const postsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setAllPosts(postsData);
    };
    fetchPosts();
  }, []);

  useEffect(() => {
    if (!searchQuery.trim()) {
      setFilteredPosts([]);
      return;
    }
    const filtered = allPosts.filter(post => 
      post.content?.toLowerCase().includes(searchQuery.toLowerCase())
    );
    setFilteredPosts(filtered);
  }, [searchQuery, allPosts]);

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
      // Update local state to reflect deletion
      setAllPosts(allPosts.filter(p => p.id !== postId));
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
    <div className="search-container">
      <div className="glass" style={{ 
        display: 'flex', 
        alignItems: 'center', 
        gap: '12px', 
        padding: '16px 24px',
        marginBottom: '32px'
      }}>
        <SearchIcon size={20} style={{ color: 'var(--text-muted)' }} />
        <input
          type="text"
          placeholder="Search for keywords, topics, or issues..."
          className="input-field"
          style={{ background: 'none', border: 'none', padding: '0', fontSize: '1.1rem' }}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      <div className="posts-feed">
        {filteredPosts.map(post => (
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

export default Search;
