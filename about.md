---
layout : article
title: Hi I'm Alex
tags: AI Neurology Art
mode: normal
about_ocean: true

header:
  background: 'linear-gradient(135deg, rgb(61, 43, 30), rgb(44, 32, 23))'
article_header:
  type: overlay
  height: 180px
  background_image: false
  background_color: transparent
show_date: true

---

<style>
/* About only: the water remains fixed while the reading panels scroll. */
body { background:#302218; }
.page__main-inner { isolation:isolate; background:#302218 !important; }
.page__header { position:relative !important; z-index:3; }
.page__header .header { background:rgba(34,25,19,.88) !important; }
.page__content { background:transparent !important; }
.article__header--overlay { position:relative; z-index:1; pointer-events:none; }
.article__header--overlay .overlay { background:transparent !important; min-height:180px !important; padding:24px 0 !important; }
.article__header--overlay .hero__content { padding-top:0 !important; margin:16px 0 !important; }
.article__header--overlay .article__header { display:inline-block; padding:16px 24px; margin:0; background:rgba(24,20,16,.82); border:1px solid rgba(201,166,117,.34); }
.article__header--overlay .article__header, .article__header--overlay .article__header h1, .article__header--overlay .article__header h1 a { color:#f0d9b5 !important; }
.article__header--overlay .overlay__excerpt { display:none; }
.page__content > .main { max-width:880px; }
.layout--article .article__content { background:transparent !important; }
.about-ocean { position:fixed; inset:0; width:100%; height:100%; border:0; z-index:0; pointer-events:none; background:#302218; }
.about-panel { position:relative; z-index:1; margin:0 0 24px; padding:26px 32px; background:rgba(24,20,16,.86); border:1px solid rgba(201,166,117,.32); box-shadow:0 5px 22px rgba(13,10,8,.18); color:#eae0d1; }
.about-panel h2,.about-panel h3 { margin-top:0 !important; color:#f0d9b5; }
.about-panel p:last-child { margin-bottom:0; }
.about-panel a { color:#e2ab72; }
.about-panel.about-section-heading { padding:16px 32px; margin-bottom:18px; }
.about-section-heading h2 { margin:0 !important; }
.page__footer,.article__sharing,.article__section-navigator,.article__footer { position:relative; z-index:1; }
.page__footer { background:rgba(24,20,16,.86); }
#about-ocean-toggle { position:fixed; right:16px; bottom:16px; z-index:5; padding:7px 11px; border:1px solid rgba(201,166,117,.55); color:#f0d9b5; background:rgba(24,20,16,.9); font:12px Georgia,serif; cursor:pointer; }
#about-ocean-toggle:focus-visible { outline:2px solid #e2ab72; outline-offset:3px; }
#about-ocean-toggle[hidden] { display:none; }
@media(max-width:600px) { .about-panel { padding:20px 18px; margin-bottom:16px; background:rgba(24,20,16,.90); } .about-panel.about-section-heading { padding:13px 18px; } .article__header--overlay .overlay { min-height:135px !important; } #about-ocean-toggle { right:10px; bottom:10px; } }
@media(prefers-reduced-motion:reduce) { #about-ocean-toggle { display:none; } }
@media print { .about-ocean,#about-ocean-toggle { display:none!important; } .about-panel { color:#111; background:white; box-shadow:none; border:0; padding:0; } .about-panel h2,.about-panel h3,.about-panel a { color:#111; } }
</style>
<iframe class="about-ocean" id="about-ocean" src="/assets/about-ocean.html?v=3" title="Decorative ocean animation" aria-hidden="true" tabindex="-1"></iframe>
<button id="about-ocean-toggle" type="button" aria-pressed="false">Pause background</button>
<script>
(function(){var frame=document.getElementById('about-ocean'),button=document.getElementById('about-ocean-toggle'),paused=false;
function sync(){if(frame.contentWindow)frame.contentWindow.postMessage({type:'about-ocean-pause',paused:paused},location.origin);}
button.addEventListener('click',function(){paused=!paused;button.setAttribute('aria-pressed',String(paused));button.textContent=paused?'Resume background':'Pause background';sync();});
frame.addEventListener('load',sync);
})();
</script>

<section class="about-panel" markdown="1">

## About me

I've made this as a collection for some thoughts, projects, and ideas. I'm a Senior AI Engineer at Origin. I'm fascinated by human perception and cognition so I spend a lot of time studying math, generative art, economics, neurology, and biology. I work at the intersection of AI and cybersecurity, both in securing AI systems and using AI to enhance cyber operations. I love mentoring and collaborating with other so please feel free to reach out! [Here's my blog](https://alexb1200.github.io/blog) and [Here's my art](https://alexb1200.github.io/art) and [Here's my github](https://github.com/alexb1200).

</section>

<section class="about-panel" markdown="1">

## Alexander Byrne

Senior AI Engineer @ Origin

[LinkedIn](https://www.linkedin.com/in/alexander-byrne-80337413b/)

I work at the intersection of AI and cybersecurity, both in securing AI systems and using AI to enhance cyber operations. With a background in applied mathematics and expertise in ethical hacking and machine learning, I develop innovative solutions for complex security challenges. My research includes published work on Reinforcement Learning for autonomous systems and Large Language Models.

At MITRE, I was a SME and individual contributor for projects implementing AI for cyber operations, multi-modal intelligence systems, and adversarial behavior modeling. Now at Origin, I apply that same research background to building AI security products that help organizations monitor and secure AI usage at scale.

I thrive on solving complex technical challenges and transitioning research into practical capabilities for sponsors. I love teaching and mentoring. I've mentored interns and junior staff as well as led bi-monthly trainings on machine learning to spin up cyber staff new to the area.

</section>

<section class="about-panel about-section-heading" markdown="1">

## Experience

</section>

<section class="about-panel" markdown="1">

### Senior AI Engineer – Origin
*Jan 2026–Present*

Senior AI Engineer at Origin, working across our AI security product from backend infrastructure to efficient ML inference to massively scalable clustering algorithms, and how all of it comes together to help businesses understand and secure their AI usage. I designed a clustering algorithm that organizes and searches through huge volumes of AI activity while still catching rare, unusual behavior. From there, my work spans making our models faster and cheaper to run in production, red-teaming LLMs, training fast custom embedding models, and simulating user and agent behavior to test our systems. I rely heavily on AI coding agents in my own work and consider myself AI-native.

</section>

<section class="about-panel" markdown="1">

### Principal Investigator – NIRO @ MITRE
*Jan 2025–Jan 2026*

As Principal Investigator on the NIRO ECRP, I led a solo, year-long research project to develop a novel neural network architecture using Graph Neural Networks (GNNs) and Reinforcement Learning (RL) for autonomous cyber defense. The goal was to create an agent capable of end-to-end detection and response in simulated environments, able to generalize across arbitrary observation and action spaces. I implemented PPO from scratch in PyTorch, extending it to graph environments, and integrated the solution with MITRE's FARLAND blue team operation simulation.

The final model succeeded in small environments and generalized to environments up to 40x larger than those seen in training, including against adversaries employing novel strategies, and in the process uncovered a misaligned, exploitative strategy rooted in a race condition in the simulation. I managed over $100k in funding for the project, authored funding proposals for sponsors, and was in the process of securing $600k in additional funding before leaving MITRE. I utilized Julia, CleanRL, Python, PyTorch, PyTorch Geometric, and Ray. Most recognition has been internal, with demonstrations to stakeholders.

</section>

<section class="about-panel" markdown="1">

### Lead Researcher – OCCULT @ MITRE
*Jan 2024–Jan 2026*

OCCULT is a project focused on evaluating the offensive cyber capabilities of Large Language Models. I designed and built the CyberLayer-based test, which, alongside QA and BloodHound-based tests, enabled us to assess LLMs in simulated cyber operations. By scaling CyberLayer's scenario generation, I produced over 100 million unique network instances, leveraging real-world tools and architectures to create a massive cyber dataset. I scaled the simulation and inference pipeline to run millions of simulations on our federal AI sandbox supercomputer cluster, using DSPy, Python, vllm, PostgreSQL, agent-based simulation, and HuggingFace.

The project was adopted by major DoD cyber agencies for ongoing model evaluation and received continued funding. The team presented findings at Blackhat 2024 and 2025 as well as other conferences and released our work on arXiv. The work has been briefed to congressional staffers and the Whitehouse as well.

</section>

<section class="about-panel" markdown="1">

### AI/ML Researcher – HF @ MITRE
*Jan 2024–Jan 2026*

This project focuses on training, experimenting with, and orchestrating multi-modal models and large language models for various government sponsors. I introduced the main research direction and completed research on creating multi-modal architectures that support image, text, audio, radio frequency, depth, and infrared data. I delivered scalable training code and proof-of-concept solutions, including a vector database for semantic search over multi-modal data and integration with AI agents.

I developed training code for a foundation multi-modal model with delivery to the sponsor, with the ability to add new modalities and a novel unsupervised training method for fully unsupervised modality extension. I used PyTorch and PyTorch Lightning, and the project has received increasing sponsor funding and positive feedback.

</section>

<section class="about-panel" markdown="1">

### Machine Learning Engineer – FusionSearch @ MITRE
*Jan 2024–Jan 2025*

The Fusion Search project is a multi-modal semantic search engine built to help forensic investigators orient and comb through terabytes of multimedia collect. I transitioned capabilities from a previous project PIONEER to the sponsor and built the machine learning and vector search backend for the capability, able to scale to terabytes of data and enable new kinds of semantic and cross-modal search. The backend supports forensic workflows over image, video, audio, and text data, leveraging scalable ML infrastructure.

</section>

<section class="about-panel" markdown="1">

### RL Architect / Researcher – Mantle @ MITRE
*Jan 2024–Jan 2025*

Mantle is a branch of the MITRE Caldera project exploring Reinforcement Learning for new adversary behavior. I architected, designed, and implemented in Python, PyTorch Geometric, and RLLib a GNN-based agent to handle dynamic cyber environments and train end-to-end, solving the issue of action parameterization in cyber environments. This work allowed RL agents to operate in environments with variable action spaces, making them adaptable to real-world scenarios. The architecture was validated in both toy and realistic cyber environments. I worked with a team, and the project transitioned to ECRP with over $100k in funding for further research, with internal demonstrations.

</section>

<section class="about-panel" markdown="1">

### AI Engineer / Developer – CyberLayer and PIONEER @ MITRE
*Feb 2023–Feb 2024*

CyberLayer is a MITRE internal gym-API compatible high-fidelity cyber simulation. PIONEER built tools and prototypes centered around assisting and automating red team operations, with testing in CyberLayer. I contributed to CyberLayer's development and built AI agents, assistants, semantic search capabilities, and phishing agents to help red team operators. I authored an internal white paper detailing a builder's recipe for creating AI agents in a cyber operator context and the pitfalls encountered. I transitioned a multi-modal semantic search engine to an operational cyber forensics unit, enabling investigators to search over hundreds of terabytes of forensic collect. Technologies used included FAISS, PyTorch, Python, TIKA, and Pandas.

</section>

<section class="about-panel" markdown="1">

### Software Engineer – Dioptra Machine Learning Test Bench @ MITRE
*Jun 2022–Feb 2024*

Dioptra is a NIST-sponsored test bench made to evaluate machine learning models for fairness and adversarial robustness. I architected, designed, and implemented in Python a measurement module for Dioptra to enable researchers and practitioners to quickly test hypotheses and develop meaningful conclusions from data. My module streamlined experiment creation and metric collection, implemented access control, and provided REST API functionality. This was a joint project with NIST, and the full product was released on GitHub.

</section>

<section class="about-panel" markdown="1">

### Undergraduate Research Assistant – FIU ADWISE
*Aug 2021–Dec 2022*

I initially worked as an assistant to a graduate student working on Multiparty Secure Computation. I then began a self-directed project on lattice-based cryptography using machine learning to increase the efficiency of sampling algorithms used to generate keys, in order to increase the feasibility of post-quantum encryption on IoT devices. Proof of concept was developed in Mathematica and implemented in Python using TensorFlow 2.

</section>

<section class="about-panel" markdown="1">

### Undergraduate Researcher – UAV Swarms @ FIU ACyD
*Jun 2020–Aug 2021*

I developed a novel reinforcement learning algorithm to coordinate a swarm of UAVs on a search mission in a simulated environment. I then extended this work to deep reinforcement learning, implementing the algorithm in TensorFlow 2 and Python. I was published in IEEE SmartComp as first co-author.

</section>
