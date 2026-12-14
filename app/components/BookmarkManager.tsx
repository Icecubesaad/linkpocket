"use client";

import { FormEvent, useMemo, useState } from "react";

type Bookmark = { id: string; title: string; url: string; description: string; createdAt: string };

export default function BookmarkManager({ initialBookmarks }: { initialBookmarks: Bookmark[] }) {
  const [bookmarks, setBookmarks] = useState(initialBookmarks);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const visible = useMemo(() => bookmarks.filter((item) => `${item.title} ${item.description} ${item.url}`.toLowerCase().includes(query.toLowerCase())), [bookmarks, query]);

  async function addBookmark(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSaving(true);
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    try {
      const response = await fetch("/api/bookmarks", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title: form.get("title"), url: form.get("url"), description: form.get("description") }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not save bookmark");
      setBookmarks((current) => [result, ...current]);
      formElement.reset();
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "Could not save bookmark");
    } finally {
      setSaving(false);
    }
  }

  async function removeBookmark(id: string) {
    const response = await fetch(`/api/bookmarks/${id}`, { method: "DELETE" });
    if (response.ok) setBookmarks((current) => current.filter((item) => item.id !== id));
    else setError("Could not remove that bookmark. Try again.");
  }

  return <>
    <form className="add-form" onSubmit={addBookmark}>
      <label>Link title<input name="title" placeholder="A name you will remember" maxLength={120} required /></label>
      <label>Web address<input name="url" type="url" placeholder="https://example.com" maxLength={2048} required /></label>
      <label className="wide">Why save it? <input name="description" placeholder="A short note for future you" maxLength={500} /></label>
      <button disabled={saving}>{saving ? "Saving…" : "Save link"}<span aria-hidden="true"> ↗</span></button>
    </form>
    {error && <p className="error" role="alert">{error}</p>}
    <div className="library-heading"><div><span className="eyebrow">YOUR COLLECTION</span><h2>Saved for later <span className="count">{bookmarks.length}</span></h2></div><label className="search">Search<input aria-label="Search bookmarks" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Title, note or URL" /></label></div>
    <div className="bookmark-grid">{visible.map((item) => <article className="bookmark" key={item.id}><div className="bookmark-top"><span className="domain">{new URL(item.url).hostname}</span><button className="delete" type="button" aria-label={`Remove ${item.title}`} onClick={() => removeBookmark(item.id)}>×</button></div><h3><a href={item.url} target="_blank" rel="noreferrer">{item.title}</a></h3><p>{item.description || "No note added yet."}</p><time>{new Date(item.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</time></article>)}
      {visible.length === 0 && <div className="empty"><span>↗</span><h3>{query ? "No matching links" : "Your pocket is empty"}</h3><p>{query ? "Try a different search." : "Save the first useful link and keep it close."}</p></div>}
    </div>
  </>;
}
