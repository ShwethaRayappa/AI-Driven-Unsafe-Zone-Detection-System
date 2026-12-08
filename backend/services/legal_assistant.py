from typing import Dict, List

LEGAL_KNOWLEDGE_BASE: List[Dict] = [
    {
        "topic": "Stalking & Unwanted Tracking",
        "keywords": ["stalk", "stalking", "follow", "following", "monitor", "tracking", "watch"],
        "sections": ["BNS Section 78", "IPC Section 354D"],
        "helplines": ["112 (Emergency)", "1091 (Women Helpline)", "181 (Karnataka Women Helpline)"],
        "response": (
            "Stalking is a punishable offense under Section 78 of the Bharatiya Nyaya Sanhita (BNS) "
            "(formerly IPC Section 354D). It covers following a woman, repeatedly contacting or attempting "
            "to contact her despite clear disinterest, or monitoring her internet, email, or electronic "
            "communications. Preserve screenshots, call logs, and timestamps, and report immediately via "
            "112 or at the nearest Bengaluru police station / Pink Hoysala patrol."
        ),
    },
    {
        "topic": "Sexual Harassment & Unwelcome Advances",
        "keywords": ["harass", "harassment", "touch", "comment", "catcall", "eve teasing", "unwelcome"],
        "sections": ["BNS Section 75", "IPC Section 354A", "BNS Section 74 (IPC 354)"],
        "helplines": ["112 (Emergency)", "1091 (Women Helpline)"],
        "response": (
            "Sexual harassment is punishable under BNS Section 75 (formerly IPC 354A). It includes unwelcome "
            "physical contact/advances, demanding sexual favors, showing pornography against a woman's will, "
            "or making sexually colored remarks. Assault or criminal force to outrage a woman's modesty is "
            "covered under BNS Section 74 (IPC 354). You can call 112 or 1091 immediately."
        ),
    },
    {
        "topic": "Zero FIR & Emergency Police Procedure",
        "keywords": ["zero fir", "fir", "police", "complaint", "emergency", "procedure", "report", "station"],
        "sections": ["BNSS Section 173 (Zero FIR)", "CrPC Section 154"],
        "helplines": ["112 (ERSS / Suraksha)", "1091 (Women Helpline)", "100"],
        "response": (
            "You have the legal right to file a Zero FIR at ANY police station in India, regardless of where "
            "the incident took place — police cannot refuse registration citing jurisdiction. Under BNSS, a "
            "woman's statement in sexual offense cases should be recorded by a woman police officer at a "
            "place of her choice, and you are entitled to a free copy of the FIR immediately. In Bengaluru, "
            "dial 112 (Suraksha / Pink Hoysala) for rapid dispatch."
        ),
    },
    {
        "topic": "Workplace Sexual Harassment (POSH Act)",
        "keywords": ["workplace", "office", "boss", "colleague", "posh", "icc", "job", "work"],
        "sections": ["POSH Act 2013", "SHe-Box Portal"],
        "helplines": ["181 (Women Helpline)", "shebox.wcd.gov.in"],
        "response": (
            "Under the Sexual Harassment of Women at Workplace (Prevention, Prohibition and Redressal) Act, "
            "2013 (POSH Act), every organization with 10+ employees must have an Internal Complaints Committee "
            "(ICC). You can file a written complaint within 3 months of the incident (extendable up to 6 months). "
            "For smaller workplaces or complaints against an employer, approach the District Local Complaints "
            "Committee (LCC) or submit via the Government SHe-Box portal."
        ),
    },
    {
        "topic": "Cyber Harassment, Voyeurism & Online Blackmail",
        "keywords": ["cyber", "online", "photo", "video", "leak", "blackmail", "morphed", "voyeurism", "instagram", "whatsapp"],
        "sections": ["BNS Section 77 (IPC 354C)", "IT Act Sections 66E & 67"],
        "helplines": ["1930 (Cyber Crime)", "cybercrime.gov.in", "112"],
        "response": (
            "Capturing or sharing private images without consent is punishable under BNS Section 77 (formerly "
            "IPC 354C - Voyeurism) and Information Technology Act Sections 66E (privacy violation) and 67. "
            "Do not delete messages or profiles—take full-screen screenshots with URLs/timestamps and report "
            "immediately on cybercrime.gov.in (you can report anonymously) or call 1930."
        ),
    },
    {
        "topic": "Domestic Violence & Family Protection",
        "keywords": ["domestic", "husband", "in-laws", "dowry", "abuse", "violence", "home"],
        "sections": ["PWDVA 2005", "BNS Section 85 (IPC 498A)"],
        "helplines": ["181 (Abhayam / Sakhi One Stop Centre)", "1091", "112"],
        "response": (
            "The Protection of Women from Domestic Violence Act, 2005 (PWDVA) protects women from physical, "
            "emotional, verbal, sexual, and economic abuse. You can seek Protection Orders, Residence Orders, "
            "and Monetary Relief through a Magistrate or Protection Officer. In Karnataka, dial 181 to reach "
            "Sakhi One Stop Centres for free legal aid, medical care, counseling, and temporary shelter."
        ),
    },
    {
        "topic": "Bengaluru Night Travel & Safety Resources",
        "keywords": ["bengaluru", "bangalore", "night", "cab", "auto", "bus", "travel", "hoysala", "suraksha"],
        "sections": ["Bengaluru City Police Suraksha", "Pink Hoysala"],
        "helplines": ["112 (Suraksha)", "1091", "080-22943225 (BCP Control Room)"],
        "response": (
            "When traveling at night in Bengaluru: share live route coordinates via SheSecure SOS, verify cab/auto "
            "plates before boarding, and prefer main well-lit corridors. Bengaluru City Police operates dedicated "
            "Pink Hoysala patrol units and Safety Islands across major junctions; dialing 112 connects directly "
            "to the Suraksha emergency dispatch system."
        ),
    },
]


def get_legal_advice(message: str) -> Dict:
    msg = (message or "").strip().lower()
    if not msg:
        return {
            "topic": "General Legal Guidance",
            "sections": ["BNS Sections 74-78", "BNSS Section 173"],
            "helplines": ["112 (Emergency)", "1091 (Women Helpline)", "181 (Karnataka Women Helpline)"],
            "response": (
                "Ask me about stalking, workplace harassment (POSH), cyber blackmail, Zero FIR filing, "
                "domestic violence protection, or Bengaluru emergency helplines."
            ),
        }

    best_entry = None
    best_score = 0
    for entry in LEGAL_KNOWLEDGE_BASE:
        score = sum(1 for kw in entry["keywords"] if kw in msg)
        if score > best_score:
            best_score = score
            best_entry = entry

    if best_entry and best_score > 0:
        return {
            "topic": best_entry["topic"],
            "sections": best_entry["sections"],
            "helplines": best_entry["helplines"],
            "response": best_entry["response"],
        }

    return {
        "topic": "Women's Safety Legal Overview",
        "sections": ["BNS Sections 74, 75, 77, 78", "BNSS Section 173 (Zero FIR)"],
        "helplines": ["112 (Emergency)", "1091 (Women Helpline)", "181 (Sakhi / Abhayam)", "1930 (Cyber Crime)"],
        "response": (
            "Under Indian law, women are protected under BNS Sections 74–78 (formerly IPC 354–354D) against "
            "assault, harassment, voyeurism, and stalking, as well as the POSH Act (workplace) and PWDVA 2005 "
            "(domestic violence). For immediate danger in Bengaluru, call 112 or 1091; you also have the right "
            "to file a Zero FIR at any police station."
        ),
    }
