import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Edit,
  Flag,
  Heart,
  MapPin,
  MessageCircle,
  Send,
  Trash2,
  User,
} from 'lucide-react';
import api, { getErrorMessage } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import LoadingState from '../components/LoadingState';
import AlertBanner from '../components/AlertBanner';
import ReportModal from '../components/ReportModal';

export default function PostDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const { t, tCategory, formatNumber, formatDateLocal } = useLanguage();
  const navigate = useNavigate();

  const [post, setPost] = useState(null);
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [commentText, setCommentText] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);

  const [editingCommentId, setEditingCommentId] = useState(null);
  const [editingCommentText, setEditingCommentText] = useState('');

  const [reportModal, setReportModal] = useState({ open: false, targetType: 'ForumPost', targetId: null });

  const loadPost = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/forum/${id}`);
      setPost(res.data?.data?.post);
      setComments(res.data?.data?.comments || []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadPost();
  }, [loadPost]);

  const handleToggleLike = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    try {
      const res = await api.post(`/forum/${id}/like`);
      setPost((prev) => ({
        ...prev,
        likesCount: res.data.data.likesCount,
        isLikedByMe: res.data.data.isLikedByMe,
      }));
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleDeletePost = async () => {
    if (!window.confirm('Delete this post and all its comments?')) return;
    try {
      await api.delete(`/forum/${id}`);
      navigate('/forum');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }
    setSubmittingComment(true);
    setError('');
    try {
      const res = await api.post(`/forum/${id}/comments`, { content: commentText });
      setComments((prev) => [...prev, res.data.data.comment]);
      setPost((prev) => ({ ...prev, commentsCount: res.data.data.commentsCount }));
      setCommentText('');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleUpdateComment = async (commentId) => {
    setError('');
    try {
      const res = await api.put(`/forum/comments/${commentId}`, { content: editingCommentText });
      setComments((prev) =>
        prev.map((c) => (c._id === commentId ? res.data.data.comment : c))
      );
      setEditingCommentId(null);
      setSuccess('Comment updated.');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleDeleteComment = async (commentId) => {
    if (!window.confirm('Delete this comment?')) return;
    try {
      const res = await api.delete(`/forum/comments/${commentId}`);
      setComments((prev) => prev.filter((c) => c._id !== commentId));
      setPost((prev) => ({ ...prev, commentsCount: res.data.data.commentsCount }));
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  if (loading) return <LoadingState />;
  if (!post) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12">
        <AlertBanner type="error" message={error || 'Post not found.'} />
        <Link to="/forum" className="btn-secondary mt-4">
          <ArrowLeft className="w-4 h-4 icon-directional" strokeWidth={1.5} />
          <span>{t('common.back')}</span>
        </Link>
      </div>
    );
  }

  const isPostOwnerOrAdmin =
    user && (String(post.author?._id) === String(user._id) || user.role === 'admin');

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <Link to="/forum" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#007BFF]">
        <ArrowLeft className="w-4 h-4 icon-directional" strokeWidth={1.5} />
        <span>{t('nav.community')}</span>
      </Link>

      <AlertBanner type="error" message={error} onClose={() => setError('')} />
      <AlertBanner type="success" message={success} onClose={() => setSuccess('')} />

      <article className="card-surface p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-medium text-[#007BFF] bg-[#F5F9FF] px-3 py-1 rounded-[6px]">
              {tCategory(post.category)}
            </span>
            {post.location && (
              <span className="inline-flex items-center gap-1 text-slate-500">
                <MapPin className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.5} />
                <bdi>{post.location}</bdi>
              </span>
            )}
          </div>
          <span className="text-xs text-slate-500 tabular-nums">{formatDateLocal(post.createdAt)}</span>
        </div>

        <h1 className="text-2xl sm:text-3xl font-semibold text-[#1E293B]">
          <bdi>{post.title}</bdi>
        </h1>

        <div className="flex items-center gap-2 text-xs text-slate-600">
          <User className="w-4 h-4 text-slate-400" strokeWidth={1.5} />
          <span className="font-medium text-[#1E293B]"><bdi>{post.author?.name}</bdi></span>
        </div>

        {post.image && (
          <img
            src={post.image}
            alt={post.title}
            className="w-full max-h-96 object-contain rounded-[12px] bg-slate-50 border border-slate-100"
          />
        )}

        <p className="text-sm sm:text-base text-slate-700 whitespace-pre-line leading-relaxed">
          <bdi>{post.content}</bdi>
        </p>

        <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4">
            <button
              onClick={handleToggleLike}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] border text-sm font-medium tabular-nums transition-colors ${
                post.isLikedByMe
                  ? 'border-red-200 bg-red-50 text-red-600'
                  : 'border-slate-900/10 text-slate-600 hover:border-red-200 hover:text-red-500'
              }`}
            >
              <Heart className={`w-4 h-4 ${post.isLikedByMe ? 'fill-current' : ''}`} strokeWidth={1.5} />
              <span>{formatNumber(post.likesCount ?? 0)}</span>
            </button>
            <span className="inline-flex items-center gap-1.5 text-sm text-slate-500 tabular-nums">
              <MessageCircle className="w-4 h-4" strokeWidth={1.5} />
              <span>{formatNumber(comments.length)} {t('forum.comments')}</span>
            </span>
          </div>

          <div className="flex items-center gap-2">
            {isPostOwnerOrAdmin ? (
              <>
                <Link to={`/forum/${post._id}/edit`} className="btn-secondary px-3 py-1.5 text-xs">
                  <Edit className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>{t('common.edit')}</span>
                </Link>
                <button onClick={handleDeletePost} className="btn-danger px-3 py-1.5 text-xs">
                  <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>{t('common.delete')}</span>
                </button>
              </>
            ) : (
              user && (
                <button
                  onClick={() =>
                    setReportModal({ open: true, targetType: 'ForumPost', targetId: post._id })
                  }
                  className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-red-600"
                >
                  <Flag className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>{t('common.report')}</span>
                </button>
              )
            )}
          </div>
        </div>
      </article>

      <section className="card-surface p-6 sm:p-8 space-y-5">
        <h2 className="text-lg font-semibold text-[#1E293B] tabular-nums">
          {t('forum.comments')} ({formatNumber(comments.length)})
        </h2>

        {user ? (
          <form onSubmit={handleAddComment} className="flex gap-2">
            <input
              type="text"
              required
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder={t('forum.addComment')}
              className="input-field flex-1"
            />
            <button type="submit" disabled={submittingComment} className="btn-primary shrink-0">
              <Send className="w-4 h-4 icon-directional" strokeWidth={1.5} />
              <span>{submittingComment ? t('common.loading') : t('forum.addComment')}</span>
            </button>
          </form>
        ) : (
          <div className="p-4 rounded-[12px] bg-[#F5F9FF] flex items-center justify-between gap-3">
            <p className="text-sm text-slate-600">{t('auth.loginSub')}</p>
            <Link to="/login" className="btn-primary text-xs">{t('nav.login')}</Link>
          </div>
        )}

        <div className="space-y-3">
          {comments.length === 0 ? (
            <p className="text-sm text-slate-500">—</p>
          ) : (
            comments.map((c) => {
              const canEdit =
                user && (String(c.author?._id) === String(user._id) || user.role === 'admin');
              return (
                <div key={c._id} className="p-4 rounded-[12px] bg-slate-50 border border-slate-100 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#1E293B]"><bdi>{c.author?.name}</bdi></span>
                    <span className="text-slate-400 tabular-nums">{formatDateLocal(c.createdAt)}</span>
                  </div>

                  {editingCommentId === c._id ? (
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={editingCommentText}
                        onChange={(e) => setEditingCommentText(e.target.value)}
                        className="input-field flex-1 py-1.5"
                      />
                      <button
                        onClick={() => handleUpdateComment(c._id)}
                        className="btn-primary px-3 py-1.5 text-xs"
                      >
                        {t('common.save')}
                      </button>
                      <button
                        onClick={() => setEditingCommentId(null)}
                        className="btn-secondary px-3 py-1.5 text-xs"
                      >
                        {t('common.cancel')}
                      </button>
                    </div>
                  ) : (
                    <p className="text-sm text-slate-700"><bdi>{c.content}</bdi></p>
                  )}

                  <div className="flex items-center gap-3 text-xs">
                    {canEdit && editingCommentId !== c._id && (
                      <>
                        <button
                          onClick={() => {
                            setEditingCommentId(c._id);
                            setEditingCommentText(c.content);
                          }}
                          className="text-slate-500 hover:text-[#007BFF]"
                        >
                          {t('common.edit')}
                        </button>
                        <button
                          onClick={() => handleDeleteComment(c._id)}
                          className="text-slate-500 hover:text-red-600"
                        >
                          {t('common.delete')}
                        </button>
                      </>
                    )}
                    {user && String(c.author?._id) !== String(user._id) && (
                      <button
                        onClick={() =>
                          setReportModal({ open: true, targetType: 'Comment', targetId: c._id })
                        }
                        className="text-slate-400 hover:text-red-600"
                      >
                        {t('common.report')}
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      <ReportModal
        isOpen={reportModal.open}
        onClose={() => setReportModal({ open: false, targetType: 'ForumPost', targetId: null })}
        targetType={reportModal.targetType}
        targetId={reportModal.targetId}
        title={t('common.report')}
      />
    </div>
  );
}
