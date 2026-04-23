import React, { useState, useEffect } from 'react';
import { 
  collection, 
  query, 
  orderBy, 
  onSnapshot, 
  deleteDoc, 
  doc 
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Shield, Trash2, AlertCircle } from 'lucide-react';
import { toast } from 'react-hot-toast';

const AdminDashboard = () => {
  const [posts, setPosts] = useState([]);

  useEffect(() => {
    const q = query(collection(db, 'posts'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const postsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setPosts(postsData);
    });

    return unsubscribe;
  }, []);

  const handleDelete = async (postId) => {
    if (!window.confirm('Are you sure you want to delete this post?')) return;
    
    try {
      await deleteDoc(doc(db, 'posts', postId));
      toast.success('Post removed by moderator');
    } catch (error) {
      toast.error('Failed to delete post');
    }
  };

  return (
    <div className="admin-container">
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '32px' }}>
        <div style={{ padding: '10px', background: 'rgba(239, 68, 68, 0.1)', borderRadius: '12px', color: 'var(--error)' }}>
          <Shield size={24} />
        </div>
        <div>
          <h1 style={{ fontSize: '1.5rem' }}>Moderator Dashboard</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Review and manage campus content.</p>
        </div>
      </div>

      <div className="glass" style={{ padding: '0', overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: 'rgba(255,255,255,0.02)', textAlign: 'left', borderBottom: '1px solid var(--border-color)' }}>
              <th style={{ padding: '16px 24px', color: 'var(--text-muted)', fontWeight: '500' }}>Post Content</th>
              <th style={{ padding: '16px 24px', color: 'var(--text-muted)', fontWeight: '500' }}>Author ID</th>
              <th style={{ padding: '16px 24px', color: 'var(--text-muted)', fontWeight: '500' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {posts.map(post => (
              <tr key={post.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                <td style={{ padding: '16px 24px', maxWidth: '400px' }}>
                  <p style={{ 
                    whiteSpace: 'nowrap', 
                    overflow: 'hidden', 
                    textOverflow: 'ellipsis',
                    fontSize: '0.95rem'
                  }}>
                    {post.content}
                  </p>
                </td>
                <td style={{ padding: '16px 24px', color: 'var(--text-muted)', fontSize: '0.8rem', fontFamily: 'monospace' }}>
                  {post.authorId.substring(0, 8)}...
                </td>
                <td style={{ padding: '16px 24px' }}>
                  <button 
                    onClick={() => handleDelete(post.id)}
                    style={{ background: 'none', color: 'var(--error)', padding: '8px', borderRadius: '8px' }}
                  >
                    <Trash2 size={18} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {posts.length === 0 && (
          <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
            No posts to moderate.
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;
