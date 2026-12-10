import { requireFarmer } from '@/lib/session';
import { farmerReviews } from '@/lib/data';
import { replyReview } from '@/lib/actions';
import { FarmerNav } from '@/components/farmer-nav';
import { dateText } from '@/lib/format';

export const metadata = { title: '후기' };

export default async function FarmerReviews() {
  const farmer = await requireFarmer();
  const reviews = farmerReviews(farmer.id);
  return (
    <div className="wrap">
      <FarmerNav name={farmer.name} current="/farmer/reviews" />
      <div className="card">
        {reviews.length === 0 ? <p className="muted">아직 후기가 없습니다.</p> : null}
        {reviews.map((r) => (
          <div className="review" key={r.id}>
            <div className="who"><span className="stars">{'★'.repeat(r.rating)}</span> {r.author} · {r.product_title} · {dateText(r.created_at)}</div>
            <p className="body">{r.body}</p>
            <form action={replyReview} style={{ marginTop: 10 }}>
              <input type="hidden" name="reviewId" value={r.id} />
              <textarea name="reply" defaultValue={r.reply ?? ''} maxLength={500} placeholder="답글을 남겨 보세요." aria-label="답글" style={{ minHeight: 70 }} />
              <button className="btn gray sm" style={{ marginTop: 6 }}>{r.reply ? '답글 고치기' : '답글 달기'}</button>
            </form>
          </div>
        ))}
      </div>
    </div>
  );
}
