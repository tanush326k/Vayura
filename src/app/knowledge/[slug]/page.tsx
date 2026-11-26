import { notFound } from "next/navigation";
import { getKnowledgeArticle, ALL_KNOWLEDGE_ARTICLES } from "@/lib/knowledge";
import KnowledgeArticleView from "@/components/KnowledgeArticleView";

export function generateStaticParams() {
  return ALL_KNOWLEDGE_ARTICLES.map((a) => ({ slug: a.slug }));
}

export default async function KnowledgeArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = getKnowledgeArticle(slug);
  if (!article) {
    notFound();
  }
  return <KnowledgeArticleView article={article} />;
}
