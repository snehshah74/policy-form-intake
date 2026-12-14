'use strict';
// Made-up demo: a homeowners carrier, Juniper Ridge Mutual, is going live on a claims-letter platform in six states.
// The carrier, its forms, endorsements, templates and notes are all invented. The form wording was written for this
// demo; it follows the usual shape of a homeowners special form but is not any filed form.

const BASE = `JRM HO 100 01 24
HOMEOWNERS POLICY - SPECIAL FORM
Page 1 of 6
SECTION I - PROPERTY COVERAGES
A. Coverage A - Dwelling
We cover the dwelling on the residence premises shown in the Declarations, including structures attached to the dwelling.
B. Coverage B - Other Structures
We cover other structures on the residence premises set apart from the dwelling by clear space.
C. Coverage C - Personal Property
We cover personal property owned or used by an insured while it is anywhere in the world.
D. Coverage D - Loss Of Use
If a loss covered under this Section makes the residence premises not fit to live in, we cover additional living expense.
Page 2 of 6
SECTION I - PERILS INSURED AGAINST
A. Coverage A And B
We insure against direct physical loss to property described in Coverages A and B unless the loss is excluded in Section I - Exclusions.
B. Coverage C
We insure for direct physical loss to property described in Coverage C caused by a peril listed in this policy unless the loss is excluded in Section I - Exclusions.
Page 3 of 6
SECTION I - EXCLUSIONS
A. We do not insure for loss caused directly or indirectly by any of the following. Such loss is excluded regardless of any other cause or event contributing concurrently or in any sequence to the loss.
1. Ordinance Or Law
Ordinance Or Law means any ordinance or law requiring or regulating the construction, demolition, remodeling, renovation or repair of property.
2. Earth Movement
Earth Movement means earthquake, landslide, mudflow, subsidence or sinkhole, whether caused by natural or human forces.
3. Water
Water means flood, surface water, waves, tidal water or overflow of a body of water; water which backs up through sewers or drains; or water below the surface of the ground which seeps through a foundation.
4. Power Failure
Power Failure means the failure of power or other utility service if the failure takes place off the residence premises.
5. Neglect
Neglect means neglect of an insured to use all reasonable means to save and preserve property at and after the time of a loss.
6. War
War includes undeclared war, civil war, insurrection, rebellion or revolution.
7. Nuclear Hazard
This exclusion pertains to Nuclear Hazard to the extent set forth in the Nuclear Hazard Clause.
8. Intentional Loss
Intentional Loss means any loss arising out of any act an insured commits or conspires to commit with the intent to cause a loss.
9. Governmental Action
Governmental Action means the destruction, confiscation or seizure of property by order of any governmental or public authority.
B. We do not insure for loss to property described in Coverages A and B caused by any of the following. However, any ensuing loss not excluded is covered.
1. Weather Conditions
Weather Conditions, but only if weather conditions contribute in any way with a cause or event excluded in A. above.
2. Faulty Work
Faulty, inadequate or defective planning, design, workmanship, materials or maintenance.
3. Fungi, Wet Rot Or Bacteria
Presence, growth or spread of fungi, wet rot or bacteria, unless hidden within walls or ceilings and resulting from a covered accidental discharge of water.
Page 4 of 6
SECTION I - CONDITIONS
A. Duties After Loss
In case of a loss to covered property, you must give prompt notice to us, protect the property from further damage, and send to us, within 60 days after our request, your signed, sworn proof of loss.
B. Loss Settlement
Covered property losses are settled at replacement cost without deduction for depreciation, subject to the conditions in this paragraph.
C. Appraisal
If you and we fail to agree on the amount of loss, either may demand an appraisal of the loss. Each party will choose a competent and impartial appraiser within 20 days after receiving a written request from the other.
D. Suit Against Us
No action can be brought against us unless there has been full compliance with all of the terms under Section I of this policy and the action is started within two years after the date of loss.
E. Loss Payment
We will pay you unless some other person is named in the policy or is legally entitled to receive payment. Loss will be payable 60 days after we receive your proof of loss.
F. Mortgage Clause
If a mortgagee is named in this policy, any loss payable under Coverage A or B will be paid to the mortgagee and you, as interests appear.
Page 5 of 6
SECTION II - EXCLUSIONS
A. Motor Vehicle Liability
Coverages E and F do not apply to any motor vehicle liability.
B. Expected Or Intended Injury
Coverages E and F do not apply to bodily injury or property damage which is expected or intended by an insured.
C. Business
Coverages E and F do not apply to bodily injury or property damage arising out of or in connection with a business conducted from the residence premises.
Page 6 of 6
SECTIONS I AND II - CONDITIONS
A. Policy Period
This policy applies only to loss which occurs during the policy period.
B. Concealment Or Fraud
We provide no coverage for an insured who, whether before or after a loss, has intentionally concealed or misrepresented any material fact or circumstance, engaged in fraudulent conduct, or made false statements relating to this insurance.
C. Cancellation
You may cancel this policy at any time by returning it to us or by letting us know in writing of the date cancellation is to take effect.
D. Nonrenewal
We may elect not to renew this policy. We may do so by delivering to you, or mailing to you at your mailing address shown in the Declarations, written notice at least 30 days before the expiration date of this policy.
`;

const ENDORSEMENTS = `JRM HO 101 FL 03 25
SPECIAL PROVISIONS - FLORIDA

SECTION I - EXCLUSIONS, Paragraph A.2. Earth Movement is replaced by the following:
2. Earth Movement
Earth Movement means earthquake, landslide, mudflow or subsidence, whether caused by natural or human forces. This exclusion does not apply to catastrophic ground cover collapse.

SECTION I - CONDITIONS, Paragraph A. Duties After Loss is amended: the words "within 60 days after our request" are replaced by "within 60 days after our written request, which will include a proof of loss form".

SECTION I - EXCLUSIONS, Paragraph A.8. Intentional Loss is replaced by the following:
8. Intentional Loss
Intentional Loss means any loss arising out of any act an insured commits or conspires to commit with the intent to cause a loss. This exclusion does not apply to an insured who did not cooperate in or contribute to the creation of the loss.

With respect to the Concealment Or Fraud condition that applies to both Sections, we replace that condition with the following:
B. Concealment Or Fraud
We do not provide coverage for an insured who has intentionally concealed or misrepresented any material fact or circumstance, engaged in fraudulent conduct, or made false statements relating to this insurance, if the concealment, misrepresentation or statement was made after a loss.

The following is added to SECTION I - EXCLUSIONS, Paragraph A.:
10. Sinkhole Loss
Sinkhole Loss means loss caused by sinkhole activity, unless Sinkhole Loss coverage is shown in the Declarations.

Hurricane deductible: the hurricane deductible shown in the Declarations applies to loss caused by windstorm during a hurricane.
---
JRM HO 101 LA 06 24
SPECIAL PROVISIONS - LOUISIANA

SECTION I - CONDITIONS, Paragraph D. Suit Against Us is replaced by the following:
D. Suit Against Us
No action can be brought against us unless there has been full compliance with all of the terms under Section I of this policy and the action is started within 24 months after the inception of the loss.

In Section I Conditions, the Appraisal provision no longer applies.

SECTION I - EXCLUSIONS, Paragraph A.3. Water is replaced by the following:
3. Water
Water means flood, surface water, waves, tidal water or overflow of a body of water, or water which backs up through sewers or drains, unless Water Backup coverage is shown in the Declarations.

SECTION I - EXCLUSIONS, Paragraph A.8. Neglect is replaced by the following:
5. Neglect
Neglect means neglect of an insured to use all reasonable means to save and preserve property at and after the time of a loss, when the property is endangered by a peril insured against.
---
JRM HO 101 TX 07 22
SPECIAL PROVISIONS - TEXAS

SECTION I - EXCLUSIONS, Paragraph B.3. Fungi, Wet Rot Or Bacteria is deleted.

We replace item 1 of the Section I Exclusions (Ordinance Or Law) with the following:
1. Ordinance Or Law
Ordinance Or Law means any ordinance or law requiring or regulating the construction, demolition, remodeling, renovation or repair of property, except to the extent coverage is provided under Ordinance Or Law Coverage shown in the Declarations.

SECTION I - CONDITIONS, Paragraph E. Loss Payment is amended: the words "60 days after we receive your proof of loss" are replaced by "5 business days after we notify you that we will pay the claim".

SECTIONS I AND II - CONDITIONS, Paragraph D. Nonrenewal is amended: the words "at least 30 days" are replaced by "at least 30 days, with the reason for nonrenewal,".
---
JRM HO 101 AZ 06 24
SPECIAL PROVISIONS - ARIZONA

SECTION I - CONDITIONS, Paragraph C. Appraisal is replaced by the following:
C. Appraisal
If you and we fail to agree on the amount of loss, either may demand an appraisal of the loss. Each party will choose a competent and impartial appraiser within 30 days after receiving a written request from the other.
---
JRM HO 101 AZ 01 27
SPECIAL PROVISIONS - ARIZONA

SECTION I - CONDITIONS, Paragraph C. Appraisal is replaced by the following:
C. Appraisal
If you and we fail to agree on the amount of loss, either may make a written demand for an appraisal. Each party will choose a competent and impartial appraiser within 30 days after receiving the written demand.

SECTIONS I AND II - CONDITIONS, Paragraph B. Concealment Or Fraud is replaced by the following:
B. Concealment Or Fraud
We provide no coverage for an insured who has intentionally concealed or misrepresented any material fact or circumstance with intent to deceive us.
---
JRM HO 101 NV 03 25
SPECIAL PROVISIONS - NEVADA

Earth Movement, as described under the Section I exclusions, is amended so that the words "earthquake, landslide, mudflow, subsidence or sinkhole" read "earthquake, landslide, mudflow or subsidence".

SECTION I - CONDITIONS, Paragraph A. Duties After Loss is replaced by the following:
A. Duties After Loss
In case of a loss to covered property, you must give prompt notice to us, protect the property from further damage, and send to us, within 60 days after we provide you a proof of loss form, your signed proof of loss.
`;

const q = s => '"' + String(s).replace(/"/g, '""') + '"';
const T = [
  ['DEN-EM-01', 'Denial', 'FL;LA;TX;AZ;NV;CO;GA', 'Section I - Exclusions A.2', 'Earth Movement means earthquake, landslide, mudflow, subsidence or sinkhole, whether caused by natural or human forces.'],
  ['DEN-WTR-01', 'Denial', 'FL;LA;TX;AZ;NV;CO;GA', 'Section I - Exclusions A.3', 'water below the surface of the ground which seeps through a foundation'],
  ['ROR-FRD-01', 'Reservation of rights', 'FL;LA;TX;AZ;NV;CO', 'Sections I and II - Conditions B', 'We provide no coverage for an insured who, whether before or after a loss, has intentionally concealed or misrepresented any material fact or circumstance'],
  ['ROR-DUT-01', 'Reservation of rights', 'FL;LA;TX;AZ;NV;CO;GA', 'Section I - Conditions A', 'send to us, within 60 days after our request, your signed, sworn proof of loss'],
  ['APR-ACK-01', 'Appraisal acknowledgment', 'FL;LA;TX;AZ;NV;CO', 'Section I - Conditions C', 'Each party will choose a competent and impartial appraiser within 20 days after receiving a written request from the other.'],
  ['DEN-NEG-01', 'Denial', 'FL;LA;TX;AZ;NV;CO', 'Section I - Exclusions A.5', 'Neglect means neglect of an insured to use all reasonable means to save and preserve property at and after the time of a loss.'],
  ['DEN-INT-01', 'Denial', 'FL;LA;TX;AZ;NV;CO', 'Section I - Exclusions A.8', 'Intentional Loss means any loss arising out of any act an insured commits or conspires to commit with the intent to cause a loss.'],
  ['DEN-FWK-01', 'Partial denial', 'FL;LA;TX;AZ;NV;CO;GA', 'Section I - Exclusions B.2', 'Faulty, inadequate or defective planning, design, workmanship, materials or maintenance.'],
  ['DEN-MLD-01', 'Partial denial', 'FL;LA;TX;AZ;NV;CO', 'Section I - Exclusions B.3', 'Presence, growth or spread of fungi, wet rot or bacteria'],
  ['DEN-ORD-01', 'Partial denial', 'FL;LA;TX;AZ;NV;CO', 'Section I - Exclusions A.1', 'Ordinance Or Law means any ordinance or law requiring or regulating the construction, demolition, remodeling, renovation or repair of property.'],
  ['PAY-01', 'Payment', 'FL;LA;TX;AZ;NV;CO', 'Section I - Conditions E', 'Loss will be payable 60 days after we receive your proof of loss.'],
  ['SUIT-01', 'Closing', 'FL;LA;TX;AZ;NV;CO', 'Section I - Conditions D', 'the action is started within two years after the date of loss'],
  ['NR-01', 'Nonrenewal', 'FL;LA;TX;AZ;NV;CO', 'Sections I and II - Conditions D', 'written notice at least 30 days before the expiration date of this policy'],
  ['DEN-WAR-01', 'Denial', 'FL;LA;TX;AZ;NV;CO', 'Section I - Exclusions A.6', 'War includes undeclared war, civil war, insurrection, rebellion or revolution.'],
  ['DEN-PWR-01', 'Denial', 'FL;LA;TX;AZ;NV;CO', 'Section I - Exclusions A.4', 'We do not cover loss from a power failure, wherever it happens.'],
];
const TEMPLATES = 'template_id,letter_type,states,cites,quoted_text\n' + T.map(r => r.slice(0, 3).join(',') + ',' + q(r[3]) + ',' + q(r[4])).join('\n') + '\n';

const NOTES = `Kickoff with Juniper Ridge Mutual claims ops on Dec 9, 2026. Homeowners claim letters go live Jan 12, 2027.
Go-live states: FL, LA, TX, AZ, NV, CO.
Base form is JRM HO 100 01 24 in every state.
Colorado stays on the plain form until the CO amendatory clears the DOI; nothing to layer there yet.
AZ: the 01 27 filing only kicks in for new business written on or after 1/1/27, so every open claim is still on 06 24.
Their letter templates live in one library and get reused across states; they want to know which ones break where.
LA adjusters still send appraisal acknowledgments out of habit, and claims ops is not sure that is right.
GA is in the template library but is not part of this go-live.`;

// What a careful reader takes from the open endorsement blocks and the notes. Used when no model key is set, so the
// sample shows the agent's result, and as the plan the scripted test model submits. Every item passes the same checks.
const READING = {
  blocks: [
    { block: 'FL 03 25 #4', action: 'replace', clause: 'I&II CONDITIONS B' },
    { block: 'FL 03 25 #6', action: 'info' },
    { block: 'LA 06 24 #2', action: 'delete', clause: 'I CONDITIONS C' },
    { block: 'LA 06 24 #4', action: 'replace', clause: 'I EXCLUSIONS A.5' },
    { block: 'TX 07 22 #2', action: 'replace', clause: 'I EXCLUSIONS A.1' },
    { block: 'NV 03 25 #1', action: 'amend', clause: 'I EXCLUSIONS A.2', old_words: 'earthquake, landslide, mudflow, subsidence or sinkhole', new_words: 'earthquake, landslide, mudflow or subsidence' },
  ],
  scope: [{ states: ['FL', 'LA', 'TX', 'AZ', 'NV', 'CO'], line: 2 }],
  editions: [{ state: 'AZ', edition: '06 24', line: 5 }],
  base_only: [{ state: 'CO', line: 4 }],
  questions: [
    { question: 'LA 06 24 block 4 points at A.8 but names Neglect and carries a new item 5. I applied it to A.5 Neglect. Can you confirm, and correct the endorsement reference if it is a typo?' },
    { question: 'The LA endorsement removes the Appraisal condition, so the appraisal acknowledgment template has nothing to cite there. Should LA adjusters stop sending it?', line: 7 },
    { question: 'When the CO amendatory is approved, can you send it so CO letters can be checked again?', line: 4 },
  ],
  assumptions: [
    { text: 'The FL hurricane deductible line changes no policy wording, so it is kept as a note on the FL policy, not as an edit.' },
    { text: 'AZ claims open today are on the 06 24 edition; the 01 27 edition is loaded but not used.', line: 5 },
    { text: 'GA templates are not checked, since GA is not part of this go-live.', line: 8 },
  ],
  summary: 'Every endorsement instruction is placed and CO is confirmed on the base form. What holds go-live is the template library: several templates quote wording a state changed or deleted.',
};

module.exports = { BASE, ENDORSEMENTS, TEMPLATES, NOTES, READING };
