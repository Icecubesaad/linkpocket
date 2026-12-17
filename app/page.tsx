import BookmarkManager from "./components/BookmarkManager";
import { ensureSchema, prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function Home() {
  await ensureSchema();
  const bookmarks = await prisma.bookmark.findMany({ orderBy: { createdAt: "desc" } });
  const initialBookmarks = bookmarks.map((item) => ({ ...item, createdAt: item.createdAt.toISOString() }));
  return <main className="page-shell"><header className="masthead"><a className="brand" href="/" aria-label="LinkPocket home"><span className="brand-mark">↗</span> linkpocket</a><span className="top-note">A SMALL SPACE FOR GOOD FINDS</span></header><section className="hero"><div className="hero-copy"><span className="eyebrow">YOUR PERSONAL LINK LIBRARY</span><h1>Keep the good<br /><em>things close.</em></h1><p>Articles, tools, places to return to. Save a link and remember why it mattered.</p></div><div className="hero-stamp" aria-hidden="true"><span>COLLECT</span><b>↗</b><span>COME BACK</span></div></section><section className="save-panel"><div className="panel-intro"><span className="eyebrow">ADD TO YOUR POCKET</span><h2>One worth keeping?</h2><p>Save the link. Leave yourself a note.</p></div><BookmarkManager initialBookmarks={initialBookmarks} /></section><footer><span>LINKPOCKET</span><span>Made for the links you mean to revisit.</span></footer></main>;
}
