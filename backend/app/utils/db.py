from pymongo import MongoClient
from flask import g, current_app


mongo_client = None


def init_db(app):
    global mongo_client
    mongo_client = MongoClient(app.config['MONGO_URI'])



def get_db():
    if 'db' not in g:
        g.db = mongo_client[current_app.config['MONGO_DB_NAME']]
    return g.db
