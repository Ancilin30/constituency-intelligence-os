const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY;
const MODEL_NAME = 'gemini-2.5-flash';
const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL_NAME}:generateContent?key=${GEMINI_API_KEY}`;

export const isGeminiConfigured = !!(GEMINI_API_KEY && GEMINI_API_KEY !== 'your_gemini_api_key_here');

/**
 * Common helper to make fetch requests to Gemini in JSON mode
 */
async function callGeminiJSON(prompt) {
  if (!isGeminiConfigured) {
    throw new Error('Gemini API key is not configured.');
  }

  const payload = {
    contents: [
      {
        parts: [{ text: prompt }]
      }
    ],
    generationConfig: {
      responseMimeType: "application/json"
    }
  };

  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Gemini API Error (${response.status}): ${errText}`);
    }

    const data = await response.json();
    const responseText = data.candidates?.[0]?.content?.parts?.[0]?.text;
    
    if (!responseText) {
      throw new Error('Empty response from Gemini API');
    }

    return JSON.parse(responseText.trim());
  } catch (error) {
    console.error('Error in Gemini API Call:', error);
    throw error;
  }
}

/**
 * 1. Extract Structured Data from Citizen Complaint Text
 */
export async function extractComplaintData(complaintText, userSelectedLocation) {
  if (!isGeminiConfigured) {
    console.log('Running extractComplaintData in Mock Mode');
    return mockExtractComplaintData(complaintText, userSelectedLocation);
  }

  const prompt = `
    You are an AI data extractor for a city municipality.
    Analyze the following citizen complaint and extract structured information in JSON format.
    
    Citizen Complaint: "${complaintText}"
    User Selected Location Hint: "${userSelectedLocation || 'Not specified'}"
    
    Extract the following fields in the exact JSON schema:
    {
      "category": "Roads" | "Water" | "Waste" | "Healthcare" | "Education" | "Safety" | "Other",
      "location": "Ward 1" | "Ward 2" | "Ward 3" | "Ward 4" | "Ward 5" (Infer based on the text or map to one of these 5 Wards. If no location can be inferred, default to the User Selected Location Hint: "${userSelectedLocation}"),
      "severity": number (1 to 5, where 1 is low priority/annoyance like litter, and 5 is emergency/immediate hazard like water pipeline burst or live wires),
      "summary": string (a concise 1-sentence clean summary of the complaint),
      "sentiment": "Negative" | "Neutral" | "Positive" (typically negative for complaints)
    }

    Return ONLY the raw JSON object conforming to this schema. No markdown formatting, no backticks, no comments.
  `;

  return await callGeminiJSON(prompt);
}

/**
 * 2. Group/Cluster complaints using Gemini
 */
export async function clusterComplaints(complaints) {
  if (complaints.length === 0) return [];
  if (!isGeminiConfigured) {
    console.log('Running clusterComplaints in Mock Mode');
    return mockClusterComplaints(complaints);
  }

  // Format complaints for prompt to save tokens
  const formattedComplaints = complaints.map(c => ({
    id: c.id,
    text: c.text,
    category: c.category,
    location: c.location,
    severity: c.severity
  }));

  const prompt = `
    You are a machine learning data engineer. Group the following list of complaints into similarity-based clusters.
    Complaints with similar issues (e.g. leaking pipes, road potholes, street light failures, garbage piling up) in the SAME location should be grouped together.
    
    Complaints Data:
    ${JSON.stringify(formattedComplaints, null, 2)}
    
    Perform clustering and return a list of clusters. Each cluster must have:
    - a category (one of: Roads, Water, Waste, Healthcare, Education, Safety, Other)
    - a location (one of: Ward 1, Ward 2, Ward 3, Ward 4, Ward 5)
    - a list of complaintIds that belong to this cluster
    - an AI-generated summary of the problem in this cluster (concise)
    - a "recommendedAction" (what the MP should do to solve this issue)
    
    Return the response as a JSON array of objects conforming to this schema:
    [
      {
        "category": string,
        "location": string,
        "complaintIds": string[],
        "summary": string,
        "recommendedAction": string
      }
    ]
    
    Return ONLY the raw JSON array.
  `;

  return await callGeminiJSON(prompt);
}

/**
 * 3. Generate Official Response Memo
 */
export async function generateMemo(clusterSummary, clusterCategory, clusterLocation, count) {
  if (!isGeminiConfigured) {
    console.log('Running generateMemo in Mock Mode');
    return mockGenerateMemo(clusterSummary, clusterCategory, clusterLocation, count);
  }

  const prompt = `
    You are an expert Chief of Staff writing a official dispatch memo and public action plan for a Member of Parliament (MP).
    
    Based on the following complaint cluster, write an action memo:
    - Category: ${clusterCategory}
    - Location: ${clusterLocation}
    - Problem Summary: ${clusterSummary}
    - Impacted Citizens: ${count}
    
    Provide the response in the following JSON schema:
    {
      "title": string (official title of the action memo),
      "recipient": string (appropriate department head, e.g. "Director of Water Operations" or "Chief Municipal Road Engineer"),
      "body": string (3-4 paragraphs containing: 1. Overview of complaints, 2. Immediate directive to the department, 3. Proposed long-term solution, 4. Public announcement to citizens),
      "priority": "Urgent" | "High" | "Medium" | "Low"
    }

    Return ONLY the raw JSON object.
  `;

  return await callGeminiJSON(prompt);
}

/**
 * 4. Opportunity Finder Analyzer
 */
export async function analyzeOpportunityGaps(demographicData, activeComplaintsCount) {
  if (!isGeminiConfigured) {
    console.log('Running analyzeOpportunityGaps in Mock Mode');
    return mockAnalyzeOpportunityGaps(demographicData);
  }

  const prompt = `
    You are a public policy and urban planning expert advising a Member of Parliament.
    Analyze the following demographic and infrastructure gap data for five wards:
    
    Demographic & Infrastructure Gaps:
    ${JSON.stringify(demographicData, null, 2)}
    
    Active Complaints Count per Ward: ${JSON.stringify(activeComplaintsCount)}
    
    Identify 2-3 significant developmental opportunities or infrastructure projects that are currently underserved (i.e. areas with large infrastructure gaps or high vulnerability but potentially low complaint counts, or areas of high impact).
    
    For each opportunity, output:
    - title: name of the project
    - ward: which ward it target (Ward 1, 2, 3, 4, or 5)
    - opportunity: detailed description of the development project
    - reasoning: policy reasoning based on the population, income, or infrastructure gaps
    - difficulty: "Low" | "Medium" | "High"
    - impact: "Medium" | "High" | "Transformational"
    
    Return the response as a JSON array of objects conforming to this schema:
    [
      {
        "title": string,
        "ward": string,
        "opportunity": string,
        "reasoning": string,
        "difficulty": string,
        "impact": string
      }
    ]
    
    Return ONLY the raw JSON array.
  `;

  return await callGeminiJSON(prompt);
}


/* ==========================================================================
   MOCK BACKUPS (For Offline/Hackathon No-Key Mode)
   ========================================================================== */

function mockExtractComplaintData(text, location) {
  const lowerText = text.toLowerCase();
  let category = 'Other';
  let severity = 2;
  let summary = 'Citizen complaint submitted.';
  let sentiment = 'Negative';

  // Basic keyword classification
  if (lowerText.includes('pothole') || lowerText.includes('road') || lowerText.includes('street') || lowerText.includes('highway') || lowerText.includes('asphalt')) {
    category = 'Roads';
    severity = lowerText.includes('accident') || lowerText.includes('deep') ? 4 : 3;
    summary = 'Potholes and poor road surface conditions reported.';
  } else if (lowerText.includes('water') || lowerText.includes('pipe') || lowerText.includes('leak') || lowerText.includes('drain') || lowerText.includes('sewage')) {
    category = 'Water';
    severity = lowerText.includes('burst') || lowerText.includes('flooding') ? 5 : 3;
    summary = 'Water pipeline leakage or sewage drainage issue.';
  } else if (lowerText.includes('garbage') || lowerText.includes('trash') || lowerText.includes('dump') || lowerText.includes('waste') || lowerText.includes('litter')) {
    category = 'Waste';
    severity = lowerText.includes('stink') || lowerText.includes('days') ? 3 : 2;
    summary = 'Uncollected garbage piling up in public areas.';
  } else if (lowerText.includes('hospital') || lowerText.includes('doctor') || lowerText.includes('clinic') || lowerText.includes('medicine')) {
    category = 'Healthcare';
    severity = 4;
    summary = 'Clinic scheduling or healthcare access issues.';
  } else if (lowerText.includes('school') || lowerText.includes('teacher') || lowerText.includes('class') || lowerText.includes('book')) {
    category = 'Education';
    severity = 2;
    summary = 'Request for classroom maintenance or school resources.';
  } else if (lowerText.includes('theft') || lowerText.includes('dark') || lowerText.includes('light') || lowerText.includes('unsafe') || lowerText.includes('police')) {
    category = 'Safety';
    severity = lowerText.includes('theft') || lowerText.includes('crime') ? 5 : 3;
    summary = 'Safety concerns due to non-functioning streetlights or high crime.';
  }

  // Refine severity if words like 'emergency', 'urgent', 'broken' are used
  if (lowerText.includes('emergency') || lowerText.includes('critical') || lowerText.includes('broken')) {
    severity = Math.min(5, severity + 1);
  }

  // Location mapping
  let inferredLocation = location || 'Ward 1';
  for (let i = 1; i <= 5; i++) {
    if (lowerText.includes(`ward ${i}`)) {
      inferredLocation = `Ward ${i}`;
      break;
    }
  }

  // Sentiment analysis mockup
  if (lowerText.includes('angry') || lowerText.includes('worst') || lowerText.includes('terrible') || lowerText.includes('disaster')) {
    sentiment = 'Negative';
  } else if (lowerText.includes('please') || lowerText.includes('request') || lowerText.includes('suggest')) {
    sentiment = 'Neutral';
  }

  return {
    category,
    location: inferredLocation,
    severity,
    summary,
    sentiment
  };
}

function mockClusterComplaints(complaints) {
  // Simple rule-based mock clustering
  const clusters = {};
  
  complaints.forEach(c => {
    const key = `${c.category}-${c.location}`;
    if (!clusters[key]) {
      clusters[key] = {
        category: c.category,
        location: c.location,
        complaintIds: [],
        summaries: [],
      };
    }
    clusters[key].complaintIds.push(c.id);
    clusters[key].summaries.push(c.summary || c.text.substring(0, 40));
  });

  return Object.values(clusters).map(cl => {
    const categoryLower = cl.category.toLowerCase();
    let action = 'Initiate standard maintenance.';
    let summary = `Multiple issues regarding ${cl.category} in ${cl.location}.`;

    if (categoryLower === 'water') {
      action = 'Dispatch water works engineer to audit plumbing and clear local blockages.';
      summary = `Residents in ${cl.location} are experiencing major water quality and drainage pipeline issues.`;
    } else if (categoryLower === 'roads') {
      action = 'Allocate budget for road resurfacing and fill potholes on primary corridors.';
      summary = `Critical reports of hazardous potholes and damaged tarmac surface in ${cl.location}.`;
    } else if (categoryLower === 'waste') {
      action = 'Escalate collection schedule to daily and deploy waste dumpsters.';
      summary = `Complaints of garbage accumulation and delayed waste pickup in ${cl.location}.`;
    } else if (categoryLower === 'safety') {
      action = 'Initiate immediate streetlight grid repair and request police patrol presence.';
      summary = `Dimly lit streets are causing critical safety and security anxieties.`;
    }

    return {
      category: cl.category,
      location: cl.location,
      complaintIds: cl.complaintIds,
      summary,
      recommendedAction: action
    };
  });
}

function mockGenerateMemo(summary, category, location, count) {
  const title = `[Directive] Immediate Remedial Operations: ${category} Infrastructure in ${location}`;
  const recipient = category === 'Water' ? 'Director of Water & Sanitation Operations' :
                    category === 'Roads' ? 'Chief Engineer of Civil Roads Department' :
                    category === 'Waste' ? 'Head of Public Waste & Sanitation Services' :
                    category === 'Safety' ? 'Chief of Municipal Police & Street Lighting' : 'Director of Ward Services';

  const body = `To: ${recipient}
From: Office of the Member of Parliament
Date: ${new Date().toLocaleDateString()}
Subject: Direct Action Directive - ${category} issues in ${location}

We have received a substantial volume of complaints (${count} reports) indicating acute issues regarding ${category} in the ${location} zone. Specifically, citizens report: "${summary}". 

You are hereby directed to mobilize emergency inspection teams within 24 hours to assess the extent of the damage. For immediate mitigation, local contractors should be engaged to clear active bottlenecks. Let us execute visual checkpoints within 3 days.

In tandem, we will propose a line-item budget adjustment for the upcoming fiscal review to construct a sustainable, long-term asset grid in ${location}. This project will prevent future systemic collapses.

A public notice has been drafted to inform the constituency of our response. We expect a formal progress report delivered to this office by Friday. Let us prioritize citizen welfare.`;

  return {
    title,
    recipient,
    body,
    priority: count >= 5 ? 'Urgent' : count >= 3 ? 'High' : 'Medium'
  };
}

function mockAnalyzeOpportunityGaps(demographicData) {
  // Return static high-quality urban development planning recommendations
  return [
    {
      title: "Ward 2 Decentralized Clean Water Filtration Plant",
      ward: "Ward 2",
      opportunity: "Establish a community-managed solar-powered water filtration center.",
      reasoning: "Ward 2 suffers from the lowest municipal water access (only 45% coverage) combined with a low average income, making commercial purified water unaffordable for large families.",
      difficulty: "Medium",
      impact: "Transformational"
    },
    {
      title: "Ward 1 Youth Vocational Training Hub",
      ward: "Ward 1",
      opportunity: "Construct a digital skills and mechanical trade workshop using idle municipal space.",
      reasoning: "Ward 1 has a very high youth demographic (51%) but lacks educational institutes and vocational support, leading to localized underemployment.",
      difficulty: "Low",
      impact: "High"
    },
    {
      title: "Ward 3 Primary Health Clinic Upgrades",
      ward: "Ward 3",
      opportunity: "Deploy a mobile clinic and renovate existing health center to include diagnostic facilities.",
      reasoning: "Ward 3 is a highly populated low-middle income residential zone with zero public primary health clinics, forcing residents to travel over 10km for routine treatments.",
      difficulty: "High",
      impact: "High"
    }
  ];
}
