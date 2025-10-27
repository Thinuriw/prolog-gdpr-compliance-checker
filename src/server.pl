% src/server.pl
:- module(server, [server_start/0, server_stop/0]).

/* ---------- Libraries ---------- */
:- use_module(library(http/thread_httpd)).
:- use_module(library(http/http_dispatch)).
:- use_module(library(http/http_json)).     % http_read_json_dict/2, reply_json_dict/1
:- use_module(library(http/json)).
:- use_module(library(http/http_cors)).
:- set_prolog_flag(backtrace, true).

/* ---------- Knowledge base & rules ---------- */
:- use_module('../kb/kb.pl').  % used by rules (weights, etc.)
:- use_module(rules).

/* ---------- Routes ---------- */
:- http_handler(root(api/assess), api_assess_handler, [method(post), cors(*)]).
:- http_handler(root(api/health), api_health_handler, []).
:- http_handler(root(api/echo),   api_echo_handler,   [method(post), cors(*)]).

/* ---------- Server control ---------- */
server_start :-
    http_server(http_dispatch, [port(8080)]),
    format('✅ Server running at http://localhost:8080/~n').

server_stop :-
    http_current_server(http_dispatch, Port),
    http_stop_server(Port, []).

/* ---------- Health ---------- */
api_health_handler(_Request) :-
    reply_json_dict(_{status:"ok", message:"GDPR expert system running"}).

/* ---------- Echo (sanity) ---------- */
api_echo_handler(Request) :-
    ( catch(cors_enable(Request, [methods([post])]), _, true) -> true ; true ),
    catch((
        http_read_json_dict(Request, In),
        reply_json_dict(_{ok:true, got:In})
    ), E, (
        message_to_string(E, Msg),
        reply_json_dict(_{code:500, message:Msg}, [status(500)])
    )).

/* ---------- Assess ---------- */
api_assess_handler(Request) :-
    ( catch(cors_enable(Request, [methods([post])]), _, true) -> true ; true ),
    ( catch(api_assess_core(Request), E, (
          message_to_string(E, Msg),
          print_message(error, E),
          reply_json_dict(_{code:500, message:Msg}, [status(500)]),
          !
        ))
    -> true
    ;  reply_json_dict(_{code:500, message:"handler failed unexpectedly"}, [status(500)]) ),
    !.

/* ---------- Core ---------- */
api_assess_core(Request) :-
    % Step 1: Read input JSON
    ( catch(http_read_json_dict(Request, In), E0,
            ( print_message(error, E0), fail))
    -> true
    ;  throw(error(bad_request(no_or_invalid_json), _))
    ),

    % Step 2: Sanitize -> Ctx dict with defaults
    ( sanitize_ctx(In, Ctx) -> true
    ; throw(error(goal_failed(sanitize_ctx/2), _))
    ),

    % Step 3: Run rule engine
    ( catch(rules:check_all(Ctx, Findings, Score, Verdict), E1,
            ( print_message(error, E1), fail))
    -> true
    ;  throw(error(goal_failed(check_all/4), _))
    ),

    % Step 4: Convert findings to list of dicts
    ( findings_to_dicts(Findings, JFindings) -> true
    ; throw(error(goal_failed(findings_to_dicts/2), _))
    ),

    % Step 5: Reply JSON (no report_path anymore)
    Reply = _{ score:Score,
               verdict:Verdict,
               findings:JFindings,
               report_path:""        % keep field for frontend compatibility
             },
    reply_json_dict(Reply),
    !, true.

/* ---------- Sanitiser ---------- */
sanitize_ctx(In, Out) :-
    get_bool(In, collects_personal_data,         true,  A),
    get_bool(In, processes_sensitive,            false, B),
    get_bool(In, has_dpia,                       false, C),
    get_any(In,  data_retention_days,            365,   D0),
    normalize_int(D0, D),
    get_bool(In, has_encryption_at_rest,         false, E),
    get_bool(In, has_access_controls,            false, F),
    get_bool(In, cross_border_transfer,          false, G),
    get_bool(In, has_scc,                        false, H),
    get_bool(In, has_breach_plan,                false, I),
    get_bool(In, processes_minors,               false, J),
    get_bool(In, has_parental_consent_mechanism, false, K),
    get_atom(In, processing_basis,               consent, L),
    get_bool(In, uses_third_parties,             false, M),
    get_bool(In, has_dpa_with_third_parties,     false, N),
    get_bool(In, has_privacy_notice,             false, PNotice),
    get_bool(In, has_records_of_processing,      false, RoPA),
    get_bool(In, large_scale_monitoring,         false, LSM),
    get_bool(In, public_authority,               false, PubAuth),
    get_bool(In, has_dpo,                        false, DPO),
    get_bool(In, handles_dsar,                   false, DSAR),
    get_bool(In, has_vendor_risk_assessment,     false, VRA),

    dict_create(Out, ctx, [
        collects_personal_data-A,
        processes_sensitive-B,
        has_dpia-C,
        data_retention_days-D,
        has_encryption_at_rest-E,
        has_access_controls-F,
        cross_border_transfer-G,
        has_scc-H,
        has_breach_plan-I,
        processes_minors-J,
        has_parental_consent_mechanism-K,
        processing_basis-L,
        uses_third_parties-M,
        has_dpa_with_third_parties-N,
        has_privacy_notice-PNotice,
        has_records_of_processing-RoPA,
        large_scale_monitoring-LSM,
        public_authority-PubAuth,
        has_dpo-DPO,
        handles_dsar-DSAR,
        has_vendor_risk_assessment-VRA
    ]).

/* ---------- Findings -> list of dicts ---------- */
findings_to_dicts([], []).
findings_to_dicts([finding(Rule,Severity,Message)|T],
    [ _{rule_id:Rule, severity:Severity, message:Message} | DT ]) :-
    findings_to_dicts(T, DT).

/* ---------- Helpers ---------- */
normalize_int(In, Out) :-
    ( number(In) -> Out is round(In)
    ; atom(In)   -> ( atom_number(In, N) -> Out is round(N) ; Out = 365 )
    ; string(In) -> ( number_string(N, In) -> Out is round(N) ; Out = 365 )
    ; Out = 365
    ).

get_bool(D, K, Default, V) :-
    ( get_dict(K, D, X) ->
        ( X == true  -> V = true
        ; X == false -> V = false
        ; V = Default )
    ; V = Default ).

get_any(D, K, Default, V) :-
    ( get_dict(K, D, X) -> V = X ; V = Default ).

get_atom(D, K, Default, V) :-
    ( get_dict(K, D, X) ->
        ( atom(X)   -> V = X
        ; string(X) -> atom_string(V, X)
        ; V = Default )
    ; V = Default ).

pretty_val(true,  'Yes') :- !.
pretty_val(false, 'No')  :- !.
pretty_val(V, V).
