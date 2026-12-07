# Security

## Reporting a vulnerability

Please report it privately: on GitHub, open the **Security** tab of this repository and choose **Report a vulnerability**. Do not open a public issue.

Include the GNOME Shell version, what you did and what happened. You will get an answer within a week.

## Scope

Vigil holds two locks while its toggle is on: a systemd-logind `handle-lid-switch` inhibitor and a GNOME session suspend inhibitor. It runs no commands and makes no network requests. Issues worth reporting include:

- a lock that survives turning the toggle off or disabling the extension
- anything that stops the screen from locking, or lets the toggle be used to get past the lock screen
- a way for another program to take, hold or release Vigil's locks

Only the latest release is supported.
