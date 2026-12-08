---
layout : article
title: Hi I'm Alex
tags: AI Neurology Art
mode: immersive

header:
  background: 'linear-gradient(135deg, rgb(61, 43, 30), rgb(44, 32, 23))'
article_header:
  type: overlay
  background_image:
    src: /duckEdit.jpg
show_date: true

---

## About me

I've made this as a collection for some thoughts, projects, and ideas. I'm a Senior AI Engineer at Origin and a graduate of Florida International University. I'm fascinated by human perception and cognition so I spend a lot of time studying math, generative art, economics, neurology, and biology. Naturally, this led me to working with AI. An AI suggested that I add this sentence: "I'm also interested in the intersection of technology and technology." So yeah, I guess I like technology too and especially how it changes us and our perception of the world. I've worked a bit with post-quantum encryption too. [Here's my blog](https://alexb1200.github.io/blog) and [Here's my art](https://alexb1200.github.io/art) and [Here's my github](https://github.com/alexb1200).

## Alexander Byrne

Senior AI Engineer @ Origin | Top Secret Clearance

[Email me](mailto:alex.byrne72@gmail.com)

I work at the intersection of AI and cybersecurity, both in securing AI systems and using AI to enhance cyber operations. With a background in applied mathematics and expertise in ethical hacking and machine learning, I develop innovative solutions for complex security challenges. My research includes published work on Reinforcement Learning for autonomous systems and Large Language Models.

At MITRE, I was a SME and individual contributor for projects implementing AI for cyber operations, multi-modal intelligence systems, and adversarial behavior modeling. Now at Origin, I apply that same research background to building AI security products that help organizations monitor and secure AI usage at scale.

I thrive on solving complex technical challenges and transitioning research into practical capabilities for sponsors. I love teaching and mentoring. I've mentored interns and junior staff as well as led bi-monthly trainings on machine learning to spin up cyber staff new to the area.

## Experience

### Senior AI Engineer – Origin
*Jan 2026–Present*

At Origin, I develop AI security capabilities for a platform that helps organizations monitor and secure AI agent usage at scale. I designed a novel hierarchical agglomerative, graph-based clustering algorithm that scales linearly in both memory and compute with the number of vertices, adapting to data distribution, biased sampling, and issues inherent to producing kNN graphs from embeddings. This algorithm scales prompt capture to hundreds of millions of prompts while preserving rare and anomalous behavior, and is integrated into our AWS-based platform using Kafka, Kubernetes, Docker, ClickHouse, and PostgreSQL. It enables SOCs to secure agents within organizations and detect dangerous behavior, while giving business leaders and managers visibility into AI usage across their company.

I am responsible for our analysis and annotation pipeline for ingested prompt data and its ultimate quality, reducing the original false positive rate from 99% to under 8%. Designed to scale to near real-time analysis across 100k+ endpoint enterprises, the pipeline incorporates filtering, small language models, and sparse autoencoders (SAEs) for targeted detections, providing the factual basis for our agentic security alert system.

Additionally, I work on our endpoint agent, including governance and rule enforcement of company policy for customers. I've also completed research on red-teaming LLMs, trained small, hyper-fast embedding models, built a user simulation system to produce synthetic validation data, and developed experimental pipelines for analyzing and predicting patterns of user and agent behavior. I rely heavily on coding agents to accelerate my work and consider myself AI-native.

### Principal Investigator – NIRO @ MITRE
*Jan 2025–Jan 2026*

As Principal Investigator on the NIRO ECRP, I led a solo, year-long research project to develop a novel neural network architecture using Graph Neural Networks (GNNs) and Reinforcement Learning (RL) for autonomous cyber defense. The goal was to create an agent capable of end-to-end detection and response in simulated environments, able to generalize across arbitrary observation and action spaces. I implemented PPO from scratch in PyTorch, extending it to graph environments, and integrated the solution with MITRE's FARLAND blue team operation simulation.

The final model succeeded in small environments and generalized to environments up to 40x larger than those seen in training, including against adversaries employing novel strategies, and in the process uncovered a misaligned, exploitative strategy rooted in a race condition in the simulation. I managed over $100k in funding for the project, authored funding proposals for sponsors, and was in the process of securing $600k in additional funding before leaving MITRE. I utilized Julia, CleanRL, Python, PyTorch, PyTorch Geometric, and Ray. Most recognition has been internal, with demonstrations to stakeholders.

### Lead Researcher – OCCULT @ MITRE
*Jan 2024–Jan 2026*

OCCULT is a project focused on evaluating the offensive cyber capabilities of Large Language Models. I designed and built the CyberLayer-based test, which, alongside QA and BloodHound-based tests, enabled us to assess LLMs in simulated cyber operations. By scaling CyberLayer's scenario generation, I produced over 100 million unique network instances, leveraging real-world tools and architectures to create a massive cyber dataset. I scaled the simulation and inference pipeline to run millions of simulations on our federal AI sandbox supercomputer cluster, using DSPy, Python, vllm, PostgreSQL, agent-based simulation, and HuggingFace.

The project was adopted by major DoD cyber agencies for ongoing model evaluation and received continued funding. The team presented findings at Blackhat 2024 and 2025 as well as other conferences and released our work on arXiv. The work has been briefed to congressional staffers and the Whitehouse as well.

### AI/ML Researcher – HF @ MITRE
*Jan 2024–Jan 2026*

This project focuses on training, experimenting with, and orchestrating multi-modal models and large language models for various government sponsors. I introduced the main research direction and completed research on creating multi-modal architectures that support image, text, audio, radio frequency, depth, and infrared data. I delivered scalable training code and proof-of-concept solutions, including a vector database for semantic search over multi-modal data and integration with AI agents.

I developed training code for a foundation multi-modal model with delivery to the sponsor, with the ability to add new modalities and a novel unsupervised training method for fully unsupervised modality extension. I used PyTorch and PyTorch Lightning, and the project has received increasing sponsor funding and positive feedback.

### Machine Learning Engineer – FusionSearch @ MITRE
*Jan 2024–Jan 2025*

The Fusion Search project is a multi-modal semantic search engine built to help forensic investigators orient and comb through terabytes of multimedia collect. I transitioned capabilities from a previous project PIONEER to the sponsor and built the machine learning and vector search backend for the capability, able to scale to terabytes of data and enable new kinds of semantic and cross-modal search. The backend supports forensic workflows over image, video, audio, and text data, leveraging scalable ML infrastructure.

### RL Architect / Researcher – Mantle @ MITRE
*Jan 2024–Jan 2025*

Mantle is a branch of the MITRE Caldera project exploring Reinforcement Learning for new adversary behavior. I architected, designed, and implemented in Python, PyTorch Geometric, and RLLib a GNN-based agent to handle dynamic cyber environments and train end-to-end, solving the issue of action parameterization in cyber environments. This work allowed RL agents to operate in environments with variable action spaces, making them adaptable to real-world scenarios. The architecture was validated in both toy and realistic cyber environments. I worked with a team, and the project transitioned to ECRP with over $100k in funding for further research, with internal demonstrations.

### AI Engineer / Developer – CyberLayer and PIONEER @ MITRE
*Feb 2023–Feb 2024*

CyberLayer is a MITRE internal gym-API compatible high-fidelity cyber simulation. PIONEER built tools and prototypes centered around assisting and automating red team operations, with testing in CyberLayer. I contributed to CyberLayer's development and built AI agents, assistants, semantic search capabilities, and phishing agents to help red team operators. I authored an internal white paper detailing a builder's recipe for creating AI agents in a cyber operator context and the pitfalls encountered. I transitioned a multi-modal semantic search engine to an operational cyber forensics unit, enabling investigators to search over hundreds of terabytes of forensic collect. Technologies used included FAISS, PyTorch, Python, TIKA, and Pandas.

### Software Engineer – Dioptra Machine Learning Test Bench @ MITRE
*Jun 2022–Feb 2024*

Dioptra is a NIST-sponsored test bench made to evaluate machine learning models for fairness and adversarial robustness. I architected, designed, and implemented in Python a measurement module for Dioptra to enable researchers and practitioners to quickly test hypotheses and develop meaningful conclusions from data. My module streamlined experiment creation and metric collection, implemented access control, and provided REST API functionality. This was a joint project with NIST, and the full product was released on GitHub.

### Undergraduate Research Assistant – FIU ADWISE
*Aug 2021–Dec 2022*

I initially worked as an assistant to a graduate student working on Multiparty Secure Computation. I then began a self-directed project on lattice-based cryptography using machine learning to increase the efficiency of sampling algorithms used to generate keys, in order to increase the feasibility of post-quantum encryption on IoT devices. Proof of concept was developed in Mathematica and implemented in Python using TensorFlow 2.

### Undergraduate Researcher – UAV Swarms @ FIU ACyD
*Jun 2020–Aug 2021*

I developed a novel reinforcement learning algorithm to coordinate a swarm of UAVs on a search mission in a simulated environment. I then extended this work to deep reinforcement learning, implementing the algorithm in TensorFlow 2 and Python. I was published in IEEE SmartComp as first co-author.

## Education

**Florida International University (FIU), Miami, FL**

Bachelor of Science – Computer Science, GPA: 3.3

Graduation Date: January 1, 2023
