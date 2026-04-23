import React, { useState, useEffect } from 'react';
import { 
  collection, 
  addDoc, 
  query, 
  orderBy, 
  onSnapshot, 
  doc, 
  updateDoc, 
  increment 
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Send } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

const CommentSection = ({ postId, currentUser }) => {
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const q = query(
      collection(db, 'posts', postId, 'comments'), 
      orderBy('createdAt', 'desc')
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setComments(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    return unsubscribe;
  }, [postId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    setLoading(true);
    try {
      await addDoc(collection(db, 'posts', postId, 'comments'), {
        content: newComment,
        authorId: currentUser.uid,
        createdAt: new Date().toISOString()
      });
      await updateDoc(doc(db, 'posts', postId), {
        commentCount: increment(1)
      });
      setNewComment('');
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ marginTop: '20px', borderTop: '1px solid var(--border-color)', paddingTop: '20px' }}>
      <form onSubmit={handleSubmit} style={{ display: 'flex', gap: '12px', marginBottom: '20px' }}>
        <input
          type="text"
          className="input-field"
          placeholder="Write a comment..."
          style={{ height: '40px', fontSize: '0.9rem' }}
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
        />
        <button 
          type="submit" 
          disabled={loading || !newComment.trim()}
          style={{ background: 'var(--accent-gradient)', color: 'white', padding: '0 16px', borderRadius: '12px' }}
        >
          <Send size={18} />
        </button>
      </form>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {comments.map(comment => (
          <div key={comment.id} style={{ display: 'flex', gap: '12px' }}>
            <div className="avatar-anon" style={{ width: '32px', height: '32px', fontSize: '0.8rem' }}>A</div>
            <div style={{ flex: 1, background: 'rgba(255,255,255,0.03)', padding: '12px', borderRadius: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                <span style={{ fontWeight: '600', fontSize: '0.85rem' }}>Anonymous</span>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  {comment.createdAt ? formatDistanceToNow(new Date(comment.createdAt)) + ' ago' : 'now'}
                </span>
              </div>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-primary)' }}>{comment.content}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default CommentSection;
