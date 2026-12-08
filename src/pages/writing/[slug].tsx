import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import rehypePrism from 'rehype-prism-plus';
import type { NextPage } from 'next';
import { motion } from 'framer-motion';
import SiteFrame from '../../components/site/SiteFrame';
import { CityStrip } from '../../components/writing/art';
import a from '../../components/writing/Article.module.css';
import { getArticleBySlug, getAllArticlesForPaths } from '../../lib/articles';
import { Article } from '../../lib/articles';
import Link from 'next/link';
import { FaArrowLeft } from 'react-icons/fa'; // Import back arrow icon

interface ArticlePageProps {
  article: Article;
}

const ArticlePage: NextPage<ArticlePageProps> = ({ article }) => {
  // Build a lookup so markdown footnote refs can reuse tooltip hover text.
  const footnoteMap = new Map<string, string>();
  for (const match of Array.from(article.content.matchAll(/^\[\^([^\]]+)\]:\s*(.+)$/gm))) {
    footnoteMap.set(match[1], match[2]);
  }

  return (
    <SiteFrame title={`&Goliath | Writing - ${article.title}`} sky={{ kind: 'painted' }} progress folio="WRITING">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5 }}
        className={a.article}
      >
        <div className={a.backRow}>
          <Link href="/writing" className={a.back}>
            <FaArrowLeft className="inline-block mr-2" /> Back to Writing
          </Link>
        </div>

        <header className={a.cover}>
          <div className={a.coverArt} aria-hidden>
            <span className={a.rays} />
            <span className={a.sun} />
            <div className={a.coverCity}><CityStrip width={760} seed={5} /></div>
          </div>
          <h1 className={a.title} data-text={article.title}>
            {article.title}
          </h1>
          {article.subtitle && (
            <p className={a.subtitle}>{article.subtitle}</p>
          )}
        </header>

        <div className={a.body}>
          <ReactMarkdown 
            remarkPlugins={[remarkGfm]}
            rehypePlugins={[rehypeRaw, [rehypePrism, { ignoreMissing: true }]]}
            components={{
              // Style markdown section subtitles (##) to be smaller and purple.
              h2: ({ children }) => (
                <h2 className={a.h2}>
                  {children}
                </h2>
              ),
              // Keep standard markdown footnotes and preserve hover-to-view tooltips.
              a: ({ href, children, ...props }) => {
                const footnoteRefMatch = href?.match(/#user-content-fn-([A-Za-z0-9_-]+)/);
                if (footnoteRefMatch) {
                  const number = decodeURIComponent(footnoteRefMatch[1]);
                  return (
                    <a
                      {...props}
                      href={href}
                      className="footnote"
                      data-number={number}
                      data-footnote={footnoteMap.get(number) || ''}
                      aria-label={`Footnote ${number}`}
                    />
                  );
                }
                return <a {...props} href={href}>{children}</a>;
              },
              // Custom image component to handle image sizing
              img: ({ node, ...props }) => (
                <div className={a.figure}>
                  <img 
                    {...props} 
                    className={a.img}
                    alt={props.alt || ''}
                  />
                </div>
              ),
              // Custom span component to handle footnotes
              span: ({ node, className, ...props }) => {
                if (className === 'footnote') {
                  return <span className="footnote" {...props} />;
                }
                // eslint-disable-next-line jsx-a11y/alt-text -- This is a general span, not an image
                return <span className={className} {...props} />;
              },
              // Custom paragraph component to unwrap standalone images
              p: (paragraph) => {
                const { node } = paragraph;
                if (node && node.children && node.children.length === 1 && node.children[0].type === 'element' && node.children[0].tagName === 'img') {
                  // Render the image component directly, without the <p> wrapper
                  // The custom 'img' component will provide its own div wrapper
                  // ReactMarkdown will automatically use the custom 'img' component for this child
                  return <>{paragraph.children}</>;
                }
                return <p>{paragraph.children}</p>;
              }
            }}
          >
            {article.content}
          </ReactMarkdown>
          <div className={a.fin} aria-hidden><i /><i /><i /></div>
        </div>
      </motion.div>
    </SiteFrame>
  );
};

export async function getStaticPaths() {
  const articles = await getAllArticlesForPaths();
  // Ensure subtitles are null instead of undefined for paths generation, if necessary
  // Although for paths, only slug is critical. This ensures consistency if more fields were used.
  const safeArticles = articles.map(article => ({
    ...article,
    subtitle: article.subtitle === undefined ? null : article.subtitle,
  }));
  // Exclude articles that have dedicated custom pages
  const customPages = ['Cities', 'Books2026'];
  const paths = safeArticles
    .filter((article) => !customPages.includes(article.slug))
    .map((article) => ({
      params: { slug: article.slug },
    }));

  return {
    paths,
    fallback: false,
  };
}

export async function getStaticProps({ params }: { params: { slug: string } }) {
  let article = await getArticleBySlug(params.slug);

  if (!article) {
    return {
      notFound: true,
    };
  }

  // Ensure subtitle is null instead of undefined for JSON serialization
  const serializableArticle = {
    ...article,
    subtitle: article.subtitle === undefined ? null : article.subtitle,
  };

  return {
    props: {
      article: serializableArticle,
    },
  };
}

export default ArticlePage;
