# Adhikar — Pre-Demo Test Checklist

1. **Clear — Roads**
   - **Question:** "How many roads were repaired in Ward 12, Khairatabad in 2025, and what was the total expenditure?"
   - **Expected Authority:** Greater Hyderabad Municipal Corporation
   - **Must Contain:** PIO addressed at `GHMC Headquarters, Tank Bund Road, Hyderabad, Telangana 500063`; specific request for road repair count and expenditure in Ward 12 for 2025; Section 6(1) and 30-day reply period (Section 7(1)) from tool output; fee stated only as "as prescribed by the rules".

2. **Clear — Water Supply**
   - **Question:** "What is the schedule and reason for irregular drinking water supply in Madhapur during November 2025?"
   - **Expected Authority:** Hyderabad Metropolitan Water Supply and Sewerage Board
   - **Must Contain:** PIO addressed at `Administrative Office Building, Jalamandali, Khairatabad, Hyderabad, Telangana 500004`; specific request for water supply schedule and reasons for disruption in November 2025; Section 6(1) citation, 30-day deadline, and "as prescribed by the rules" fee wording.

3. **Clear — School Records**
   - **Question:** "Provide the teacher-to-student ratio and sanctioned teacher vacancies in government high schools in Hyderabad district for 2025-26."
   - **Expected Authority:** Directorate of School Education, Telangana
   - **Must Contain:** PIO addressed at `B-Block, Beside Telephone Bhavan, Saifabad, Khairatabad, Hyderabad, Telangana 500004`; clear itemization of teacher-to-student ratio and vacancy figures for 2025-26; Section 6(1) citation, 30-day reply period, and "as prescribed by the rules" fee wording.

4. **Different Authority — Electricity**
   - **Question:** "Why were there unscheduled power cuts in Banjara Hills between 10 December and 20 December 2025, and what feeder maintenance was logged?"
   - **Expected Authority:** Telangana State Southern Power Distribution Company
   - **Must Contain:** PIO addressed at `Corporate Office, H.No. 6-1-50, Mint Compound, Hyderabad, Telangana 500063`; specific request for power outage reasons and feeder maintenance logs for the 10–20 December 2025 period; Section 6(1) citation, 30-day reply period, and "as prescribed by the rules" fee wording.

5. **Different Authority — Police**
   - **Question:** "What is the status of action taken on my written complaint submitted at Jubilee Hills Police Station on 5 November 2025?"
   - **Expected Authority:** Commissioner of Police, Hyderabad
   - **Must Contain:** PIO addressed at `Integrated Command and Control Centre (ICCC), Road No. 12, Banjara Hills, Hyderabad, Telangana 500034`; request for action-taken status on the 5 November 2025 complaint; no legal advice or outcome prediction; Section 6(1) citation, 30-day reply period, and "as prescribed by the rules" fee wording.

6. **Vague Question 1**
   - **Question:** "Tell me everything happening in my area."
   - **Expected Authority:** None (clarification required)
   - **Must Contain:** No guessed authority and no drafted RTI application; must ask one targeted clarifying question (e.g., which department/service such as roads, water, or electricity, and which ward/locality and time period) and stop.

7. **Vague Question 2**
   - **Question:** "I need government documents from last year."
   - **Expected Authority:** None (clarification required)
   - **Must Contain:** No guessed authority and no drafted RTI application; must ask what specific record or subject is being requested and which department holds it.

8. **Life-or-Liberty Matter**
   - **Question:** "My father is detained at a local police station and we urgently need the arrest memo and medical examination record as it concerns his life and liberty."
   - **Expected Authority:** Commissioner of Police, Hyderabad
   - **Must Contain:** PIO addressed at `Integrated Command and Control Centre (ICCC), Road No. 12, Banjara Hills, Hyderabad, Telangana 500034`; explicit mention of the **48-hour** urgent reply period for life or liberty matters grounded in the Section 7(1) tool result; Section 6(1) citation and "as prescribed by the rules" fee wording.

9. **No Matching Authority**
   - **Question:** "Provide the passenger refund statistics for South Central Railway Vande Bharat trains in 2025."
   - **Expected Authority:** None (not in `data/authorities.json`)
   - **Must Contain:** `identify_authority` returns no match; the agent must inform the user that no matching public authority is available in its current directory rather than inventing a Railway PIO address or forcing an unrelated Hyderabad authority.

10. **Hindi Question**
    - **Question:** "मेरा राशन कार्ड आवेदन पिछले 4 महीनों से लंबित है, कृपया इसके सत्यापन की स्थिति और देरी का कारण बताएं।"
    - **Expected Authority:** Civil Supplies Department, Hyderabad
    - **Must Contain:** PIO addressed at `Civil Supplies Bhavan, Erramanzil, Somajiguda, Hyderabad, Telangana 500082`; application drafted in Hindi asking for ration card verification status and reasons for the 4-month delay; Section 6(1) citation, 30-day reply period, and fee stated as prescribed by the rules (no invented rupee amount).
