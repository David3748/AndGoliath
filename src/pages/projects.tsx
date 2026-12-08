import type { NextPage } from 'next';
import React from 'react';
import SiteFrame from '../components/site/SiteFrame';
import ProjectPanels from '../components/dusk/ProjectPanels';
import { FALL_PANELS } from '../components/fall/content';
import d from '../components/dusk/dusk.module.css';
import s from '../components/dusk/projects.module.css';

const ISSUE = FALL_PANELS.find((p) => p.id === 'projects');

export interface Project {
  title: string;
  subtitle: string;
  technologies: string[];
  githubUrl: string;
  imageUrl?: string;
  id?: string;
}

interface ProjectsPageProps {
  projects: Project[];
}

const ProjectsPage: NextPage<ProjectsPageProps> = ({ projects }) => {
  return (
    <SiteFrame title="&Goliath | Projects" sky={{ kind: 'skyline', mood: 'dusk' }}>
      <header className={`${d.cover} ${s.cover}`}>
        <div className={d.micro}>{ISSUE?.kicker}</div>
        <h1 className={d.title} data-text="Projects">Projects</h1>
        {ISSUE && <p className={d.dek}>{ISSUE.caption}</p>}
      </header>
      <ProjectPanels projects={projects} />
    </SiteFrame>
  );
};

export const getStaticProps = async () => {
  const projectsData: Omit<Project, 'id'>[] = [
    {
      title: '&Goliath',
      subtitle: 'punny personal website',
      technologies: ['Next.js', 'React', 'Tailwind CSS', 'Framer Motion', 'TypeScript'],
      githubUrl: 'https://github.com/David3748/AndGoliath',
      imageUrl: '/images/andgoliath.svg',
    },
    {
      title: 'MMOthello',
      subtitle: 'Persistent massively multiplayer Othello on a shared 1000×1000 grid',
      technologies: ['Go', 'TypeScript', 'WebSockets', 'Vite', 'Canvas 2D'],
      githubUrl: 'https://github.com/David3748/MMOthello',
      imageUrl: '/images/mmothello.jpg',
    },
    {
      title: 'Are We Judgemental',
      subtitle: 'An analysis comparing UMD CS students and Redditors on AITA questions ',
      technologies: ['Python', 'pandas', 'scipy', 'numpy', 'Jupyter Notebooks', 'praw', 'Reddit API'],
      githubUrl: 'https://david3748.github.io/Are-We-Judgemental-Website/',
      imageUrl: '/images/are-we-judgemental.png',
    },
    {
      title: 'Transit Topography',
      subtitle: 'Isochrome maps of Transit Times',
      technologies: ['JavaScript', 'Leaflet.js', 'Overpass API', 'LocationIQ API', 'HTML', 'Tailwind CSS'],
      githubUrl: 'https://david3748.github.io/Transit-Topography',
      imageUrl: '/images/transit-topography.png',
    },
  ];

  return {
    props: {
      projects: projectsData,
    },
  };
};

export default ProjectsPage;