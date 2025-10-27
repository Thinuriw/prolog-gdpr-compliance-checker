% src/rules.pl
:- module(rules, [check_all/4]).

:- use_module('../kb/kb.pl').

:- discontiguous rule/2.

% check_all(+CtxDict, -Findings, -Score, -Verdict)
check_all(Ctx, Findings, Score, Verdict) :-
    findall(F, rule(Ctx, F), Raw),
    exclude(=(pass), Raw, Findings),
    score(Findings, Score),
    verdict_from_score(Score, Verdict).

% GDPR rules

% Art.6 — Lawful basis
rule(C, finding(gdpr_a6_basis, 'WARN',
      'GDPR Art.6: Collecting personal data requires a documented lawful basis.')) :-
    get_dict(collects_personal_data, C, true).

% Art.9 — Special-category data
rule(C, finding(gdpr_a9_sensitive, 'WARN',
      'GDPR Art.9: Processing special-category data requires explicit basis and safeguards.')) :-
    get_dict(processes_sensitive, C, true).

% Art.35 — DPIA
rule(C, finding(gdpr_a35_dpia, 'FAIL',
      'GDPR Art.35: High-risk processing (e.g., special-category) without a DPIA.')) :-
    get_dict(processes_sensitive, C, true),
    get_dict(has_dpia, C, false).
rule(C, finding(gdpr_a35_dpia, 'WARN',
      'GDPR Art.35: Consider a DPIA; none reported.')) :-
    get_dict(has_dpia, C, false).

% Art.5(1)(e) — Storage limitation
rule(C, finding(gdpr_a5e_retention, 'WARN',
      'GDPR Art.5(1)(e): Retention appears long; justify or reduce.')) :-
    get_dict(data_retention_days, C, Days),
    integer(Days),
    Days > 365.

% Art.32 — Encryption at rest
rule(C, finding(gdpr_a32_encryption, 'FAIL',
      'GDPR Art.32: Encryption at rest is missing.')) :-
    get_dict(has_encryption_at_rest, C, false).

% Art.32 — Access control
rule(C, finding(gdpr_a32_access, 'FAIL',
      'GDPR Art.32: Access control / least privilege (RBAC) missing.')) :-
    get_dict(has_access_controls, C, false).

% Chapter V — International transfers
rule(C, finding(gdpr_xfer_scc, 'FAIL',
      'GDPR Ch.V: Cross-border transfers require SCCs/adequacy; SCCs not in place.')) :-
    get_dict(cross_border_transfer, C, true),
    get_dict(has_scc, C, false).

% Art.33–34 — Breach plan
rule(C, finding(gdpr_a33_breach, 'FAIL',
      'GDPR Art.33–34: Incident/breach response plan is missing.')) :-
    get_dict(has_breach_plan, C, false).

% Art.8 — Children’s data
rule(C, finding(gdpr_a8_minors, 'FAIL',
      'GDPR Art.8: Children’s data requires parental consent mechanism.')) :-
    get_dict(processes_minors, C, true),
    get_dict(has_parental_consent_mechanism, C, false).

% Art.28 — DPAs with processors
rule(C, finding(gdpr_a28_dpa, 'FAIL',
      'GDPR Art.28: Data Processing Agreements required with all processors.')) :-
    get_dict(uses_third_parties, C, true),
    get_dict(has_dpa_with_third_parties, C, false).

% Recital 47 — Legitimate interests → LIA
rule(C, finding(gdpr_lia_needed, 'WARN',
      'Recital 47: Document a Legitimate Interests Assessment (LIA).')) :-
    get_dict(processing_basis, C, legitimate_interest).

% Art.7 — Consent management
rule(C, finding(gdpr_consent_mgmt, 'WARN',
      'GDPR Art.7: Implement verifiable consent capture and withdrawal.')) :-
    get_dict(processing_basis, C, consent).

% Art.13/14 — Privacy notice
rule(C, finding(gdpr_a13_notice, 'FAIL',
      'GDPR Art.13/14: Provide a transparent privacy notice to data subjects.')) :-
    get_dict(collects_personal_data, C, true),
    get_dict(has_privacy_notice, C, false).

% Art.30 — Records of Processing (RoPA)
rule(C, finding(gdpr_a30_rops, 'FAIL',
      'GDPR Art.30: Records of Processing Activities (RoPA) required but missing.')) :-
    get_dict(collects_personal_data, C, true),
    ( get_dict(processes_sensitive, C, true)
    ; get_dict(large_scale_monitoring, C, true)
    ),
    get_dict(has_records_of_processing, C, false).

rule(C, finding(gdpr_a30_rops, 'WARN',
      'GDPR Art.30: Consider maintaining RoPA for accountability.')) :-
    get_dict(collects_personal_data, C, true),
    get_dict(has_records_of_processing, C, false),
    \+ get_dict(processes_sensitive, C, true),
    \+ get_dict(large_scale_monitoring, C, true).

% Art.37 — DPO
rule(C, finding(gdpr_a37_dpo, 'FAIL',
      'GDPR Art.37: DPO required (public authority or large-scale monitoring/special categories) but not appointed.')) :-
    dpo_required(C),
    get_dict(has_dpo, C, false).

dpo_required(C) :-
    ( get_dict(public_authority, C, true)
    ; get_dict(large_scale_monitoring, C, true)
    ; ( get_dict(processes_sensitive, C, true),
        get_dict(large_scale_monitoring, C, true) )
    ).

% Art.12–23 — Rights handling (DSAR)
rule(C, finding(gdpr_a12_rights, 'WARN',
      'GDPR Art.12–23: Provide a DSAR/rights handling process and timelines.')) :-
    get_dict(collects_personal_data, C, true),
    get_dict(handles_dsar, C, false).

% Vendor risk (good practice)
rule(C, finding(gdpr_vendor_risk, 'WARN',
      'Perform vendor risk assessments for third-party processors (Art.28, 32).')) :-
    get_dict(uses_third_parties, C, true),
    get_dict(has_vendor_risk_assessment, C, false).

% default pass
rule(_, pass).

% Scoring
score(Findings, Score) :-
    foldl(add_penalty, Findings, 100, Raw),
    Score is max(0, Raw).

add_penalty(finding(Id, Sev, _), Acc, Out) :-
    kb:weight(Id, W),
    ( Sev == 'FAIL' -> P = W
    ; Sev == 'WARN' -> P is round(W/2)
    ; P = 0 ),
    Out is Acc - P.

verdict_from_score(S, 'Excellent') :- S >= 90, !.
verdict_from_score(S, 'Good')      :- S >= 75, !.
verdict_from_score(S, 'Fair')      :- S >= 60, !.
verdict_from_score(_, 'Poor').
