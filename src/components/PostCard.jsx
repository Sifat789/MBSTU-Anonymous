import React, { useState } from 'react';
import { ThumbsUp, ThumbsDown, MessageSquare, Share2, MoreVertical, Trash2 } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import CommentSection from './CommentSection';

const PostCard = ({ post, onLike, onDislike, onDelete, currentUser }) => {
  const [showComments, setShowComments] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  
  const formatDate = (date) => {
    if (!date) return 'Just now';
    try {
      // Handle Firestore Timestamp
      if (date.toDate) return formatDistanceToNow(date.toDate()) + ' ago';
      // Handle ISO string or number
      return formatDistanceToNow(new Date(date)) + ' ago';
    } catch (e) {
      return 'Just now';
    }
  };

  const timeAgo = formatDate(post.createdAt);
  
  const hasLiked = post.likedBy?.includes(currentUser?.uid);
  const hasDisliked = post.dislikedBy?.includes(currentUser?.uid);
  const isAuthor = currentUser?.uid === post.authorId;
  const isAdmin = currentUser?.role === 'admin'; // Assuming role is in currentUser or passed separately

  return (
    <div className="post-card glass fade-in">
      <div className="post-header">
        <div className="avatar-anon" style={{ background: post.board === 'Issues' ? 'var(--error)' : 'var(--accent-gradient)' }}>
          {post.board ? post.board[0] : 'A'}
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontWeight: '600' }}>Anonymous</span>
            <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>•</span>
            <span className="post-meta">{timeAgo}</span>
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--accent-primary)', fontWeight: '500', marginTop: '2px' }}>
            #{post.board || 'General'}
          </div>
        </div>
        <div style={{ position: 'relative' }}>
          <button 
            onClick={() => setShowMenu(!showMenu)}
            style={{ color: 'var(--text-muted)', background: 'none', padding: '4px', borderRadius: '50%' }}
          >
            <MoreVertical size={18} />
          </button>
          
          {showMenu && (
            <div className="glass" style={{ 
              position: 'absolute', 
              top: '100%', 
              right: 0, 
              zIndex: 10,
              minWidth: '120px',
              padding: '4px',
              marginTop: '4px',
              border: '1px solid var(--border-color)',
              boxShadow: '0 4px 12px rgba(0,0,0,0.5)'
            }}>
              {(isAuthor || isAdmin) && (
                <button 
                  onClick={() => {
                    onDelete(post.id, post.imageUrl);
                    setShowMenu(false);
                  }}
                  style={{ 
                    width: '100%', 
                    textAlign: 'left', 
                    padding: '8px 12px', 
                    color: 'var(--error)',
                    background: 'none',
                    fontSize: '0.9rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px'
                  }}
                >
                  <Trash2 size={14} />
                  Delete
                </button>
              )}
              <button 
                onClick={() => setShowMenu(false)}
                style={{ 
                  width: '100%', 
                  textAlign: 'left', 
                  padding: '8px 12px', 
                  color: 'var(--text-secondary)',
                  background: 'none',
                  fontSize: '0.9rem'
                }}
              >
                Close
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="post-content">
        {post.content}
        {post.imageUrl && (
          <div style={{ marginTop: '16px' }}>
            <img 
              src={post.imageUrl} 
              alt="Post attachment" 
              style={{ width: '100%', borderRadius: '12px', border: '1px solid var(--border-color)' }} 
              loading="lazy"
            />
          </div>
        )}
      </div>

      <div className="post-actions">
        <button 
          className={`action-btn ${hasLiked ? 'liked' : ''}`} 
          onClick={() => onLike(post.id)}
          style={{ color: hasLiked ? 'var(--accent-primary)' : 'inherit' }}
        >
          <ThumbsUp size={18} fill={hasLiked ? 'currentColor' : 'none'} />
          <span>{post.likes || 0}</span>
        </button>
        <button 
          className={`action-btn ${hasDisliked ? 'disliked' : ''}`} 
          onClick={() => onDislike(post.id)}
          style={{ color: hasDisliked ? 'var(--accent-secondary)' : 'inherit' }}
        >
          <ThumbsDown size={18} fill={hasDisliked ? 'currentColor' : 'none'} />
          <span>{post.dislikes || 0}</span>
        </button>
        <button 
          className="action-btn" 
          onClick={() => setShowComments(!showComments)}
          style={{ color: showComments ? 'var(--text-primary)' : 'inherit' }}
        >
          <MessageSquare size={18} fill={showComments ? 'currentColor' : 'none'} />
          <span>{post.commentCount || 0}</span>
        </button>
        <button className="action-btn" style={{ marginLeft: 'auto' }}>
          <Share2 size={18} />
        </button>
      </div>

      {showComments && (
        <CommentSection postId={post.id} currentUser={currentUser} />
      )}
    </div>
  );
};

export default PostCard;
