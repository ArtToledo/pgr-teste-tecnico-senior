\echo '### reunioes: sem filtro'
EXPLAIN (ANALYZE, BUFFERS) SELECT r.id, r.planta_id, p.nome, p.codigo, r.nivel, r.data_reuniao, r.dia_semana, r.inicio, r.fim, r.status, r.campo_timer_segundos, r.resumo_texto FROM reuniao r LEFT JOIN planta p ON p.id = r.planta_id ORDER BY r.id LIMIT 13;
\echo '### reunioes: plantaId=3'
EXPLAIN (ANALYZE, BUFFERS) SELECT r.id, r.planta_id, p.nome, p.codigo, r.nivel, r.data_reuniao, r.dia_semana, r.inicio, r.fim, r.status, r.campo_timer_segundos, r.resumo_texto FROM reuniao r LEFT JOIN planta p ON p.id = r.planta_id WHERE r.planta_id = 3::bigint ORDER BY r.id LIMIT 13;
\echo '### reunioes: plantaId=999 (planta inexistente)'
EXPLAIN (ANALYZE, BUFFERS) SELECT r.id, r.planta_id, p.nome, p.codigo, r.nivel, r.data_reuniao, r.dia_semana, r.inicio, r.fim, r.status, r.campo_timer_segundos, r.resumo_texto FROM reuniao r LEFT JOIN planta p ON p.id = r.planta_id WHERE r.planta_id = 999::bigint ORDER BY r.id LIMIT 13;
\echo '### reunioes: plantaId=3, cursor=19000'
EXPLAIN (ANALYZE, BUFFERS) SELECT r.id, r.planta_id, p.nome, p.codigo, r.nivel, r.data_reuniao, r.dia_semana, r.inicio, r.fim, r.status, r.campo_timer_segundos, r.resumo_texto FROM reuniao r LEFT JOIN planta p ON p.id = r.planta_id WHERE r.planta_id = 3::bigint AND r.id > 19000 ORDER BY r.id LIMIT 13;
\echo '### reunioes: nivel=N5'
EXPLAIN (ANALYZE, BUFFERS) SELECT r.id, r.planta_id, p.nome, p.codigo, r.nivel, r.data_reuniao, r.dia_semana, r.inicio, r.fim, r.status, r.campo_timer_segundos, r.resumo_texto FROM reuniao r LEFT JOIN planta p ON p.id = r.planta_id WHERE r.nivel = 'N5' ORDER BY r.id LIMIT 13;
\echo '### reunioes: nivel=N5, cursor=19900'
EXPLAIN (ANALYZE, BUFFERS) SELECT r.id, r.planta_id, p.nome, p.codigo, r.nivel, r.data_reuniao, r.dia_semana, r.inicio, r.fim, r.status, r.campo_timer_segundos, r.resumo_texto FROM reuniao r LEFT JOIN planta p ON p.id = r.planta_id WHERE r.nivel = 'N5' AND r.id > 19900 ORDER BY r.id LIMIT 13;
\echo '### reunioes: turno=C'
EXPLAIN (ANALYZE, BUFFERS) SELECT r.id, r.planta_id, p.nome, p.codigo, r.nivel, r.data_reuniao, r.dia_semana, r.inicio, r.fim, r.status, r.campo_timer_segundos, r.resumo_texto FROM reuniao r LEFT JOIN planta p ON p.id = r.planta_id WHERE (EXTRACT(HOUR FROM r.inicio) >= 22 OR EXTRACT(HOUR FROM r.inicio) < 6) ORDER BY r.id LIMIT 13;
\echo '### reunioes: plantaId=3, nivel=N5, turno=B, cursor=15000'
EXPLAIN (ANALYZE, BUFFERS) SELECT r.id, r.planta_id, p.nome, p.codigo, r.nivel, r.data_reuniao, r.dia_semana, r.inicio, r.fim, r.status, r.campo_timer_segundos, r.resumo_texto FROM reuniao r LEFT JOIN planta p ON p.id = r.planta_id WHERE r.planta_id = 3::bigint AND r.nivel = 'N5' AND EXTRACT(HOUR FROM r.inicio) >= 14 AND EXTRACT(HOUR FROM r.inicio) < 22 AND r.id > 15000 ORDER BY r.id LIMIT 13;
\echo '### reunioes: plantaId=12, nivel=N5, turno=C'
EXPLAIN (ANALYZE, BUFFERS) SELECT r.id, r.planta_id, p.nome, p.codigo, r.nivel, r.data_reuniao, r.dia_semana, r.inicio, r.fim, r.status, r.campo_timer_segundos, r.resumo_texto FROM reuniao r LEFT JOIN planta p ON p.id = r.planta_id WHERE r.planta_id = 12::bigint AND r.nivel = 'N5' AND (EXTRACT(HOUR FROM r.inicio) >= 22 OR EXTRACT(HOUR FROM r.inicio) < 6) ORDER BY r.id LIMIT 13;
\echo '### reunioes: presencas agrupadas'
EXPLAIN (ANALYZE, BUFFERS) SELECT count(*), reuniao_id, presente, papel FROM reuniao_usuario WHERE reuniao_id IN (1,2,3,4,5,6,7,8,9,10,11,12,13) GROUP BY reuniao_id, presente, papel;
\echo '### reunioes: piaps agrupados'
EXPLAIN (ANALYZE, BUFFERS) SELECT count(*), reuniao_id, top3 FROM piap WHERE reuniao_id IN (1,2,3,4,5,6,7,8,9,10,11,12,13) GROUP BY reuniao_id, top3;
\echo '### reunioes: planos agrupados'
EXPLAIN (ANALYZE, BUFFERS) SELECT count(*), reuniao_id, concluido, status, semaforo FROM plano_acao WHERE reuniao_id IN (1,2,3,4,5,6,7,8,9,10,11,12,13) GROUP BY reuniao_id, concluido, status, semaforo;
\echo '### dashboard: planta'
EXPLAIN (ANALYZE, BUFFERS) SELECT id, nome, codigo FROM planta WHERE id = 5 LIMIT 1;
\echo '### dashboard: snapshots, dias=30'
EXPLAIN (ANALYZE, BUFFERS) SELECT id, planta_id, periodo, delay, speed_loss, waste, oee, kpi_json, recalculado FROM dashboard_snapshot WHERE planta_id = 5 ORDER BY periodo DESC, id DESC LIMIT 30;
\echo '### dashboard: metas do dia'
EXPLAIN (ANALYZE, BUFFERS) SELECT DISTINCT ON (indicador_id, periodo) indicador_id, periodo, valor, tipo_periodo FROM meta_indicador WHERE planta_id = 5 AND indicador_id IS NOT NULL AND periodo = ANY('{2026-12-31,2026-12-30,2026-12-29,2026-12-28,2026-12-27,2026-12-26,2026-12-25}'::date[]) ORDER BY indicador_id, periodo, id;
\echo '### dashboard: indicadores'
EXPLAIN (ANALYZE, BUFFERS) SELECT id, nome, unidade, meta, limite_verde, limite_amarelo FROM indicador;
\echo '### dashboard: medicoes do dia'
EXPLAIN (ANALYZE, BUFFERS) SELECT medicao.* FROM unnest('{2026-12-31,2026-12-30,2026-12-29,2026-12-28,2026-12-27,2026-12-26,2026-12-25}'::date[]) AS dia(periodo) CROSS JOIN LATERAL (SELECT id, indicador_id, periodo, real, acumulado, override_valor, origem FROM indicador_valor WHERE planta_id = 5 AND periodo = dia.periodo ORDER BY id LIMIT 8) AS medicao ORDER BY medicao.periodo, medicao.id;
\echo '### piaps: sem filtro'
EXPLAIN (ANALYZE, BUFFERS) SELECT p.id, p.planta_id, p.reuniao_id, p.problema, p.impacto, p.acao_imediata, p.top3, p.go_and_see, p.suporte_solicitado, p.status, p.criado_em, autor.id, autor.nome, autor.cargo FROM piap p LEFT JOIN pessoa autor ON autor.id = p.criado_por ORDER BY p.id LIMIT 13;
\echo '### piaps: status=ABERTO'
EXPLAIN (ANALYZE, BUFFERS) SELECT p.id, p.planta_id, p.reuniao_id, p.problema, p.impacto, p.acao_imediata, p.top3, p.go_and_see, p.suporte_solicitado, p.status, p.criado_em, autor.id, autor.nome, autor.cargo FROM piap p LEFT JOIN pessoa autor ON autor.id = p.criado_por WHERE UPPER(p.status) = 'ABERTO' ORDER BY p.id LIMIT 13;
\echo '### piaps: status=CONCLUIDO, cursor=7900'
EXPLAIN (ANALYZE, BUFFERS) SELECT p.id, p.planta_id, p.reuniao_id, p.problema, p.impacto, p.acao_imediata, p.top3, p.go_and_see, p.suporte_solicitado, p.status, p.criado_em, autor.id, autor.nome, autor.cargo FROM piap p LEFT JOIN pessoa autor ON autor.id = p.criado_por WHERE UPPER(p.status) = 'CONCLUIDO' AND p.id > 7900 ORDER BY p.id LIMIT 13;
\echo '### piaps: status=INEXISTENTE'
EXPLAIN (ANALYZE, BUFFERS) SELECT p.id, p.planta_id, p.reuniao_id, p.problema, p.impacto, p.acao_imediata, p.top3, p.go_and_see, p.suporte_solicitado, p.status, p.criado_em, autor.id, autor.nome, autor.cargo FROM piap p LEFT JOIN pessoa autor ON autor.id = p.criado_por WHERE UPPER(p.status) = 'INEXISTENTE' ORDER BY p.id LIMIT 13;
\echo '### piaps: top3=true, status=EM_ANALISE, cursor=6000'
EXPLAIN (ANALYZE, BUFFERS) SELECT p.id, p.planta_id, p.reuniao_id, p.problema, p.impacto, p.acao_imediata, p.top3, p.go_and_see, p.suporte_solicitado, p.status, p.criado_em, autor.id, autor.nome, autor.cargo FROM piap p LEFT JOIN pessoa autor ON autor.id = p.criado_por WHERE UPPER(p.status) = 'EM_ANALISE' AND p.top3 = true AND p.id > 6000 ORDER BY p.id LIMIT 13;
\echo '### piaps: comentarios recentes'
EXPLAIN (ANALYZE, BUFFERS) SELECT alvo.piap_id, recente.id, autor.nome, recente.texto, recente.criado_em FROM unnest('{6001,6002,6010,6021,6034,6040,6055,6062,6065,6068,6069,6073,6077}'::bigint[]) AS alvo(piap_id) CROSS JOIN LATERAL (SELECT c.id, c.pessoa_id, c.texto, c.criado_em FROM comentario c WHERE c.entidade_tipo = 'PIAP' AND c.entidade_id = alvo.piap_id ORDER BY c.criado_em DESC, c.id DESC LIMIT 5) recente LEFT JOIN pessoa autor ON autor.id = recente.pessoa_id ORDER BY alvo.piap_id, recente.criado_em DESC, recente.id DESC;
\echo '### piaps: escalonamentos'
EXPLAIN (ANALYZE, BUFFERS) SELECT id, piap_id, nivel_origem, nivel_destino, campo_escalonado_id, motivo, criado_em FROM escalonamento WHERE piap_id IN (6001,6002,6010,6021,6034,6040,6055,6062,6065,6068,6069,6073,6077) ORDER BY id;
\echo '### escalonamentos: sem filtro'
EXPLAIN (ANALYZE, BUFFERS) SELECT id, piap_id, nivel_origem, nivel_destino, campo_escalonado_id, motivo, criado_em FROM escalonamento ORDER BY id LIMIT 16;
\echo '### escalonamentos: nivelOrigem=N1'
EXPLAIN (ANALYZE, BUFFERS) SELECT id, piap_id, nivel_origem, nivel_destino, campo_escalonado_id, motivo, criado_em FROM escalonamento WHERE nivel_origem = 'N1' ORDER BY id LIMIT 16;
\echo '### escalonamentos: nivelOrigem=N4, cursor=13000'
EXPLAIN (ANALYZE, BUFFERS) SELECT id, piap_id, nivel_origem, nivel_destino, campo_escalonado_id, motivo, criado_em FROM escalonamento WHERE nivel_origem = 'N4' AND id > 13000 ORDER BY id LIMIT 16;
\echo '### escalonamentos: nivelDestino=N5'
EXPLAIN (ANALYZE, BUFFERS) SELECT id, piap_id, nivel_origem, nivel_destino, campo_escalonado_id, motivo, criado_em FROM escalonamento WHERE nivel_destino = 'N5' ORDER BY id LIMIT 16;
\echo '### escalonamentos: nivelOrigem=N1, nivelDestino=N5'
EXPLAIN (ANALYZE, BUFFERS) SELECT id, piap_id, nivel_origem, nivel_destino, campo_escalonado_id, motivo, criado_em FROM escalonamento WHERE nivel_origem = 'N1' AND nivel_destino = 'N5' ORDER BY id LIMIT 16;
\echo '### escalonamentos: nivelOrigem=N2, nivelDestino=N3, cursor=10000'
EXPLAIN (ANALYZE, BUFFERS) SELECT id, piap_id, nivel_origem, nivel_destino, campo_escalonado_id, motivo, criado_em FROM escalonamento WHERE nivel_origem = 'N2' AND nivel_destino = 'N3' AND id > 10000 ORDER BY id LIMIT 16;
\echo '### escalonamentos: resumo dos piaps'
EXPLAIN (ANALYZE, BUFFERS) SELECT id, problema, status, planta_id FROM piap WHERE id IN (6049,6056,6057,6060,6061,6064,6066,6068,6070,6072,6073,6075,6077,6078,6079,6080);
\echo '### escalonamentos: cadeia recursiva'
EXPLAIN (ANALYZE, BUFFERS) WITH RECURSIVE cadeia AS (SELECT e.id, e.nivel_origem, e.nivel_destino, e.campo_escalonado_id, 1 AS salto FROM escalonamento e WHERE e.id = ANY('{13000,13010,13020,13030,13040,13050,13060,13070,13080,13090,13100,13110,13120,13130,13140,13150}'::bigint[]) UNION ALL SELECT e.id, e.nivel_origem, e.nivel_destino, e.campo_escalonado_id, cadeia.salto + 1 FROM cadeia JOIN escalonamento e ON e.id = cadeia.campo_escalonado_id WHERE cadeia.salto < 4 AND cadeia.campo_escalonado_id > 0) SELECT DISTINCT id, nivel_origem, nivel_destino, campo_escalonado_id FROM cadeia ORDER BY id;
\echo '### resumo: reuniao'
EXPLAIN (ANALYZE, BUFFERS) SELECT r.id, r.planta_id, p.nome, p.codigo, r.nivel, r.data_reuniao, r.dia_semana, r.inicio, r.fim, r.status, r.campo_timer_segundos, r.resumo_texto FROM reuniao r LEFT JOIN planta p ON p.id = r.planta_id WHERE r.id = 12345;
\echo '### resumo: participantes'
EXPLAIN (ANALYZE, BUFFERS) SELECT ru.pessoa_id, ru.presente, ru.papel, pe.nome, pe.email, pe.cargo FROM reuniao_usuario ru LEFT JOIN pessoa pe ON pe.id = ru.pessoa_id WHERE ru.reuniao_id = 12345 ORDER BY ru.pessoa_id;
\echo '### resumo: pilares'
EXPLAIN (ANALYZE, BUFFERS) SELECT rp.pilar_id, rp.timer_segundos, rp.observacao, pi.descricao, pi.ordem FROM reuniao_pilar rp LEFT JOIN pilar pi ON pi.id = rp.pilar_id WHERE rp.reuniao_id = 12345 ORDER BY rp.pilar_id;
\echo '### resumo: indicadores com a meta do dia'
EXPLAIN (ANALYZE, BUFFERS) SELECT iv.id, iv.indicador_id, iv.periodo, iv.real, iv.acumulado, iv.override_valor, iv.origem, i.nome, i.unidade, i.meta, i.limite_verde, i.limite_amarelo, meta_do_dia.id, meta_do_dia.valor, meta_do_dia.tipo_periodo FROM indicador_valor iv LEFT JOIN indicador i ON i.id = iv.indicador_id LEFT JOIN LATERAL (SELECT mi.id, mi.valor, mi.tipo_periodo FROM meta_indicador mi WHERE mi.planta_id = 11 AND mi.indicador_id = iv.indicador_id AND mi.periodo = iv.periodo ORDER BY mi.id LIMIT 1) meta_do_dia ON TRUE WHERE iv.reuniao_id = 12345 ORDER BY iv.id;
\echo '### resumo: planos de acao'
EXPLAIN (ANALYZE, BUFFERS) SELECT pa.id, pe.id, pe.nome, pe.cargo, pa.descricao, pa.prazo, pa.status, pa.semaforo, pa.concluido FROM plano_acao pa LEFT JOIN pessoa pe ON pe.id = pa.dono_id WHERE pa.reuniao_id = 12345 ORDER BY pa.id;
\echo '### resumo: piaps'
EXPLAIN (ANALYZE, BUFFERS) SELECT id, criado_por, problema, impacto, acao_imediata, top3, go_and_see, suporte_solicitado, status, criado_em FROM piap WHERE reuniao_id = 12345 ORDER BY id;
\echo '### resumo: escalonamentos dos piaps'
EXPLAIN (ANALYZE, BUFFERS) SELECT id, piap_id, nivel_origem, nivel_destino, campo_escalonado_id, motivo, criado_em FROM escalonamento WHERE piap_id IN (6001, 6002) ORDER BY id;
\echo '### resumo: comentarios da reuniao e dos planos'
EXPLAIN (ANALYZE, BUFFERS) SELECT c.id, c.entidade_tipo, c.entidade_id, pe.nome, c.texto, c.criado_em FROM (SELECT id, entidade_tipo, entidade_id, pessoa_id, texto, criado_em FROM comentario WHERE entidade_tipo = 'REUNIAO' AND entidade_id = 10 UNION ALL SELECT c.id, c.entidade_tipo, c.entidade_id, c.pessoa_id, c.texto, c.criado_em FROM plano_acao pa JOIN comentario c ON c.entidade_tipo = 'PLANO' AND c.entidade_id = pa.id WHERE pa.reuniao_id = 10) c LEFT JOIN pessoa pe ON pe.id = c.pessoa_id ORDER BY c.id;
\echo '### resumo: comentarios da reuniao e dos planos, forma anterior com OR'
EXPLAIN (ANALYZE, BUFFERS) SELECT c.id, c.entidade_tipo, c.entidade_id, pe.nome, c.texto, c.criado_em FROM comentario c LEFT JOIN pessoa pe ON pe.id = c.pessoa_id WHERE (c.entidade_tipo = 'REUNIAO' AND c.entidade_id = 10) OR (c.entidade_tipo = 'PLANO' AND c.entidade_id IN (SELECT pa.id FROM plano_acao pa WHERE pa.reuniao_id = 10)) ORDER BY c.id;
