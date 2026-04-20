import os, glob

def main():
    src_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'src')
    files = glob.glob(os.path.join(src_dir, '**', '*.jsx'), recursive=True) + glob.glob(os.path.join(src_dir, '**', '*.js'), recursive=True)
    count = 0
    for f in files:
        try:
            with open(f, 'rb') as fp:
                data = fp.read()
            try:
                text = data.decode('utf-8')
            except UnicodeDecodeError:
                text = data.decode('cp1252', errors='replace')
            
            # Replace broken encodings or backslash escapes with Rs.
            # It's safer to just use Rs. to save future headaches and ensure 100% compatibility.
            new_text = text.replace('₹', 'Rs. ').replace('\\u20B9', 'Rs. ').replace('\\u20b9', 'Rs. ')
            # Also replace any weird fallback char if utf-8 failed
            new_text = new_text.replace('â‚¹', 'Rs. ')
            
            if new_text != text:
                with open(f, 'w', encoding='utf-8') as fp:
                    fp.write(new_text)
                count += 1
                print("Updated " + f)
        except Exception as e:
            print(f'Error on {f}: {e}')
    print(f'Done rewriting {count} files.')

if __name__ == "__main__":
    main()
