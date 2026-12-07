UUID = vigil@ronitjadhav
INSTALL_DIR = $(HOME)/.local/share/gnome-shell/extensions/$(UUID)

# Symlink the checkout so edits are picked up on the next login.
install:
	rm -rf $(INSTALL_DIR)
	mkdir -p $(dir $(INSTALL_DIR))
	ln -s $(CURDIR) $(INSTALL_DIR)

uninstall:
	rm -rf $(INSTALL_DIR)

pack:
	gnome-extensions pack --force \
		--extra-source=inhibitor.js \
		--extra-source=icons \
		--extra-source=LICENSE \
		.

test:
	gjs -m tests/inhibitor.test.js

lint:
	npx --yes eslint@10 .

.PHONY: install uninstall pack test lint
