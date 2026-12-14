import type { NextPage } from 'next';
import Head from 'next/head';
import dynamic from 'next/dynamic';
import { GOLIATH_URL } from '../components/fall/goliathAsset';

const GoliathFall = dynamic(() => import('../components/fall/GoliathFall'), { ssr: false });

const Home: NextPage = () => (
  <>
    <Head>
      <title>&amp;Goliath | Home</title>
      <meta name="description" content="David Lieman's website. Knock Goliath down and fall through it." />
      <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
      <link rel="preload" href={GOLIATH_URL} as="fetch" crossOrigin="anonymous" />
    </Head>
    <GoliathFall />
  </>
);

export default Home;
