# Makefile do ARA 494 Leitor RSS — banca de jornal em TypeScript.
# Node 22+ com type stripping nativo: sem build, sem dependências.

.PHONY: build test demo grafico serve assets check clean

build:
	./bin/ara494 --version

test:
	node --test tests/*.test.ts

demo:
	./bin/ara494 demo

grafico:
	./bin/ara494 grafico > assets/grafico.svg

serve:
	./bin/ara494 serve

assets:
	python3 tools/gerar_assets.py

check: test
	./bin/ara494 grafico > /tmp/ara494-grafico-check.svg
	diff assets/grafico.svg /tmp/ara494-grafico-check.svg
	./bin/ara494 demo > /dev/null

clean:
	rm -rf node_modules dist
