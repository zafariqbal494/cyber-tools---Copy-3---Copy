export interface Tool {
  id: string;
  name: string;
  shortDescription: string;
  description: string;
  icon: string;
  category: string;
  purchaseCount: number;
  specifications: string[];
  price: number;
  reviews: {
    author: string;
    rating: number;
    comment: string;
  }[];
}

export const tools: Tool[] = [
  {
    id: "network-scanner",
    name: "NexusScan Pro",
    shortDescription: "Advanced network vulnerability scanner",
    description: "NexusScan Pro is a powerful network vulnerability assessment tool designed for security professionals. It enables comprehensive scanning of network infrastructure to identify potential security gaps and vulnerabilities.",
    icon: "network",
    category: "Scanner",
    purchaseCount: 1337,
    specifications: [
      "Comprehensive network mapping",
      "CVE vulnerability database integration",
      "Multiple scanning profiles for different environments",
      "Customizable reporting with risk assessment",
      "API integration for security automation workflows"
    ],
    price: 299,
    reviews: [
      {
        author: "NetSec Expert",
        rating: 5,
        comment: "The most comprehensive network scanner I've used. Detected vulnerabilities our previous solution missed completely."
      },
      {
        author: "Security Consultant",
        rating: 4,
        comment: "Very powerful tool with extensive reporting capabilities. Learning curve is steep but worth it."
      }
    ]
  },
  {
    id: "packet-analyzer",
    name: "PacketVision",
    shortDescription: "Deep packet inspection and analysis tool",
    description: "PacketVision provides real-time network traffic analysis with advanced packet filtering capabilities. Perfect for security professionals who need to investigate suspicious network activities.",
    icon: "database",
    category: "Analyzer",
    purchaseCount: 982,
    specifications: [
      "Real-time traffic monitoring",
      "Advanced protocol analysis",
      "Anomaly detection engine",
      "Encrypted traffic inspection",
      "Session reconstruction and visualization"
    ],
    price: 249,
    reviews: [
      {
        author: "Network Admin",
        rating: 5,
        comment: "Excellent visibility into network traffic. The visualization features make complex traffic patterns easy to understand."
      },
      {
        author: "Digital Forensics Specialist",
        rating: 5,
        comment: "Crucial tool for our investigations. The ability to reconstruct sessions saves hours of work."
      }
    ]
  },
  {
    id: "breach-simulator",
    name: "BreachForce",
    shortDescription: "Ethical hacking framework for penetration testing",
    description: "BreachForce is a comprehensive penetration testing platform that simulates real-world attack scenarios to identify security weaknesses before malicious actors can exploit them.",
    icon: "key",
    category: "Penetration Testing",
    purchaseCount: 764,
    specifications: [
      "Automated exploit execution framework",
      "Custom payload generator",
      "Post-exploitation toolkit",
      "Evasion technique testing",
      "Compliance-focused reporting templates"
    ],
    price: 499,
    reviews: [
      {
        author: "Pen Tester",
        rating: 5,
        comment: "Game-changing toolkit for ethical hacking. The automated workflows save significant time during engagements."
      },
      {
        author: "Red Team Lead",
        rating: 4,
        comment: "Powerful capabilities with regular updates to match emerging threats. Some advanced features require deeper technical knowledge."
      }
    ]
  },
  {
    id: "crypto-fortress",
    name: "CryptoFortress",
    shortDescription: "End-to-end encryption and secure communications",
    description: "CryptoFortress provides military-grade encryption for sensitive communications and data storage. Designed for organizations that require the highest level of data protection.",
    icon: "lock",
    category: "Encryption",
    purchaseCount: 1205,
    specifications: [
      "End-to-end encrypted messaging",
      "Zero-knowledge architecture",
      "Secure file storage and sharing",
      "Self-destructing messages",
      "Hardware key integration support"
    ],
    price: 349,
    reviews: [
      {
        author: "Privacy Advocate",
        rating: 5,
        comment: "The gold standard for secure communications. The zero-knowledge architecture gives us complete confidence."
      },
      {
        author: "CISO",
        rating: 5,
        comment: "Implemented across our executive team for sensitive communications. Intuitive enough for non-technical users."
      }
    ]
  },
  {
    id: "threat-hunter",
    name: "ThreatHunter X",
    shortDescription: "AI-powered threat detection system",
    description: "ThreatHunter X uses advanced machine learning algorithms to detect unusual patterns and potential security threats that traditional systems might miss.",
    icon: "search",
    category: "Detection",
    purchaseCount: 543,
    specifications: [
      "AI-driven behavioral analysis",
      "Real-time threat intelligence integration",
      "Automated threat hunting workflows",
      "Low false positive rate",
      "Incident response playbooks"
    ],
    price: 599,
    reviews: [
      {
        author: "SOC Manager",
        rating: 4,
        comment: "Dramatically improved our threat detection capabilities. The AI models continue to improve with each update."
      },
      {
        author: "Threat Analyst",
        rating: 5,
        comment: "The behavioral analysis module has caught several sophisticated attacks that slipped through our other defenses."
      }
    ]
  },
  {
    id: "forensics-suite",
    name: "ForensicMaster",
    shortDescription: "Digital evidence collection and analysis",
    description: "ForensicMaster provides comprehensive tools for digital forensics investigations, helping security professionals gather and analyze evidence from various digital sources.",
    icon: "file-lock",
    category: "Forensics",
    purchaseCount: 879,
    specifications: [
      "Memory capture and analysis",
      "Disk imaging and verification",
      "File carving and recovery",
      "Timeline reconstruction",
      "Court-admissible reporting format"
    ],
    price: 449,
    reviews: [
      {
        author: "Digital Investigator",
        rating: 5,
        comment: "Essential tool for our forensic investigations. The chain-of-custody features are particularly valuable."
      },
      {
        author: "Incident Response Team Lead",
        rating: 4,
        comment: "Powerful feature set that integrates well with our existing workflow. Documentation could be more comprehensive."
      }
    ]
  }
];
